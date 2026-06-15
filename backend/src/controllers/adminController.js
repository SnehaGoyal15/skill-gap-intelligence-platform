import User from '../models/User.js'
import StudentProfile from '../models/StudentProfile.js'
import AuditLog from '../models/AuditLog.js'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { recordAuditEvent } from '../utils/auditLogger.js'
import {
  getSystemSettings as getPersistedSystemSettings,
  updateScoringWeights,
} from '../services/systemSettingsService.js'
import { applyFilters, applySearch, buildPaginationMeta, normalizePaginationParams, paginate } from '../utils/pagination.js'

const ALLOWED_ROLES = ['Student', 'Mentor', 'PlacementOfficer', 'Admin']
const DEFAULT_LIMIT = 10

function escapeRegex(value) {
  return String(value ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function parsePageValue(value, fallback = 1) {
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

function parseLimitValue(value, fallback = DEFAULT_LIMIT) {
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 50) : fallback
}

function serializeProfile(profile) {
  if (!profile) {
    return null
  }

  return {
    id: profile._id,
    userId: profile.userId,
    enrollmentId: profile.enrollmentId,
    department: profile.department,
    semester: profile.semester,
    bio: profile.bio,
    skills: profile.skills,
    status: profile.status,
    reviewerComments: profile.reviewerComments,
    reviewedBy: profile.reviewedBy,
    reviewedAt: profile.reviewedAt,
    submittedAt: profile.submittedAt,
    completedAt: profile.completedAt,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  }
}

function serializeUser(user, profile = null) {
  if (!user) {
    return null
  }

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    isEmailVerified: user.isEmailVerified,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    profile: serializeProfile(profile),
  }
}

function serializeAuditLog(log) {
  if (!log) {
    return null
  }

  return {
    id: log._id,
    userId: log.userId,
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    changes: log.changes,
    ipAddress: log.ipAddress,
    userAgent: log.userAgent,
    timestamp: log.timestamp,
    createdAt: log.createdAt,
    updatedAt: log.updatedAt,
  }
}

async function getUserAndProfile(userId) {
  const [user, profile] = await Promise.all([
    User.findById(userId),
    StudentProfile.findOne({ userId }).lean(),
  ])

  return { user, profile }
}

export const getAllUsers = asyncHandler(async (req, res) => {
  const { search = '', role = '', page = 1, limit = DEFAULT_LIMIT } = req.query ?? {}
  const { page: currentPage, limit: currentLimit } = normalizePaginationParams({ page, limit })
  const query = User.find()
  applyFilters(query, { role: role && ALLOWED_ROLES.includes(role) ? role : undefined })
  applySearch(query, ['name', 'email'], search)

  const { docs: users, pagination } = await paginate(query, currentPage, currentLimit, 'createdAt', 'desc')
  const profiles = await StudentProfile.find({ userId: { $in: users.map((user) => user._id) } }).lean()
  const profileMap = new Map(profiles.map((profile) => [String(profile.userId), profile]))

  res.status(200).json({
    success: true,
    data: users.map((user) => serializeUser(user, profileMap.get(String(user._id)) ?? null)),
    pagination: buildPaginationMeta(pagination.page, pagination.limit, pagination.total),
  })
})

export const getUserById = asyncHandler(async (req, res) => {
  const { user, profile } = await getUserAndProfile(req.params.id)

  if (!user) {
    throw new AppError('User not found.', 404)
  }

  res.status(200).json({
    success: true,
    data: serializeUser(user, profile),
  })
})

export const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body ?? {}
  if (!ALLOWED_ROLES.includes(role)) {
    throw new AppError('Invalid role provided.', 400)
  }

  const user = await User.findById(req.params.id)
  if (!user) {
    throw new AppError('User not found.', 404)
  }

  const before = user.toObject()
  user.role = role
  await user.save()

  req.auditEntityId = user._id
  req.auditChanges = {
    before: { role: before.role },
    after: { role: user.role },
  }

  res.status(200).json({
    success: true,
    message: 'User role updated successfully.',
    data: serializeUser(user, await StudentProfile.findOne({ userId: user._id }).lean()),
  })
})

export const suspendUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
  if (!user) {
    throw new AppError('User not found.', 404)
  }

  const before = user.toObject()
  if (user.status === 'Deleted') {
    throw new AppError('Deleted users cannot be suspended.', 400)
  }

  user.status = user.status === 'Active' ? 'Inactive' : 'Active'
  await user.save()

  req.auditEntityId = user._id
  req.auditChanges = {
    before: { status: before.status },
    after: { status: user.status },
  }

  res.status(200).json({
    success: true,
    message: `User status changed to ${user.status}.`,
    data: serializeUser(user, await StudentProfile.findOne({ userId: user._id }).lean()),
  })
})

export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
  if (!user) {
    throw new AppError('User not found.', 404)
  }

  const before = user.toObject()
  user.status = 'Deleted'
  user.isEmailVerified = false
  user.otp = null
  user.otpExpiresAt = null
  await user.save()

  req.auditEntityId = user._id
  req.auditChanges = {
    before: { status: before.status, role: before.role, email: before.email },
    after: { status: user.status },
  }

  res.status(200).json({
    success: true,
    message: 'User deleted successfully.',
  })
})

export const getAuditLogs = asyncHandler(async (req, res) => {
  const { userId = '', action = '', from = '', to = '', page = 1, limit = DEFAULT_LIMIT } = req.query ?? {}
  const { page: currentPage, limit: currentLimit } = normalizePaginationParams({ page, limit })
  const query = AuditLog.find().populate('userId', 'name email role')

  applyFilters(query, {
    userId,
  })
  applySearch(query, ['action', 'entityType'], action)

  if (from || to) {
    query.where('timestamp')
    if (from) {
      query.gte(new Date(from))
    }
    if (to) {
      query.lte(new Date(to))
    }
  }

  const { docs: logs, pagination } = await paginate(query, currentPage, currentLimit, 'timestamp', 'desc')

  res.status(200).json({
    success: true,
    data: logs.map(serializeAuditLog),
    pagination: buildPaginationMeta(pagination.page, pagination.limit, pagination.total),
  })
})

export const getSystemSettings = asyncHandler(async (_req, res) => {
  const settings = await getPersistedSystemSettings()

  res.status(200).json({
    success: true,
    data: settings,
  })
})

export const updateSystemSettings = asyncHandler(async (req, res) => {
  const scoringWeights = req.body?.scoringWeights ?? req.body ?? {}

  const before = await getPersistedSystemSettings()
  const updated = await updateScoringWeights(scoringWeights, req.user._id)

  await recordAuditEvent({
    req,
    action: 'SYSTEM_SETTINGS_UPDATED',
    entityType: 'SystemSetting',
    entityId: 'scoringWeights',
    changes: {
      before,
      after: updated,
    },
  })

  res.status(200).json({
    success: true,
    message: 'System settings updated successfully.',
    data: updated,
  })
})
