import StudentProfile from '../models/StudentProfile.js'
import AuditLog from '../models/AuditLog.js'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { recordAuditEvent } from '../utils/auditLogger.js'
import { createNotification } from '../services/notificationService.js'

function serializeProfile(profile, user = null) {
  if (!profile) {
    return null
  }

  return {
    id: profile._id,
    userId: profile.userId,
    fullName: user?.name ?? user?.fullName ?? '',
    email: user?.email ?? '',
    role: user?.role ?? '',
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

function sanitizeProfilePayload(body = {}) {
  const allowedFields = ['enrollmentId', 'department', 'semester', 'bio', 'skills']
  const payload = {}

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      payload[field] = body[field]
    }
  }

  return payload
}

function validateProfilePayload(payload) {
  const errors = []

  if (!String(payload.enrollmentId ?? '').trim()) {
    errors.push('enrollmentId is required')
  }

  if (!String(payload.department ?? '').trim()) {
    errors.push('department is required')
  }

  if (!String(payload.semester ?? '').trim()) {
    errors.push('semester is required')
  }

  if (!String(payload.bio ?? '').trim()) {
    errors.push('bio is required')
  }

  if (payload.skills !== undefined && !Array.isArray(payload.skills)) {
    errors.push('skills must be an array')
  }

  if (errors.length > 0) {
    throw new AppError(errors.join(', '), 400)
  }
}

async function getProfileOrFail(userId) {
  const profile = await StudentProfile.findOne({ userId })

  if (!profile) {
    throw new AppError('Profile not found.', 404)
  }

  return profile
}

export const createProfile = asyncHandler(async (req, res) => {
  const payload = sanitizeProfilePayload(req.body ?? {})
  validateProfilePayload(payload)

  const existingProfile = await StudentProfile.findOne({ userId: req.user._id })
  if (existingProfile) {
    throw new AppError('Profile already exists.', 409)
  }

  const profile = await StudentProfile.create({
    userId: req.user._id,
    ...payload,
    status: 'draft',
    reviewerComments: '',
    reviewedBy: null,
    reviewedAt: null,
    submittedAt: null,
    completedAt: null,
  })

  await recordAuditEvent({
    req,
    action: 'PROFILE_CREATED',
    entityType: 'StudentProfile',
    entityId: profile._id,
    changes: profile.toObject(),
  })

  res.status(201).json({
    success: true,
    message: 'Profile created successfully.',
    data: serializeProfile(profile, req.user),
  })
})

export const updateProfile = asyncHandler(async (req, res) => {
  const profile = await getProfileOrFail(req.user._id)

  if (String(profile.userId) !== String(req.user._id)) {
    throw new AppError('You do not have permission to update this profile.', 403)
  }

  if (['submitted', 'under_review', 'approved', 'completed'].includes(profile.status)) {
    throw new AppError('Profile cannot be edited in its current status.', 403)
  }

  const payload = sanitizeProfilePayload(req.body ?? {})
  validateProfilePayload(payload)

  const before = profile.toObject()
  Object.assign(profile, payload)

  if (profile.status === 'rejected') {
    profile.status = 'draft'
    profile.reviewerComments = ''
    profile.reviewedBy = null
    profile.reviewedAt = null
    profile.submittedAt = null
    profile.completedAt = null
  }

  await profile.save()

  await recordAuditEvent({
    req,
    action: 'PROFILE_UPDATED',
    entityType: 'StudentProfile',
    entityId: profile._id,
    changes: {
      before,
      after: profile.toObject(),
    },
  })

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: serializeProfile(profile, req.user),
  })
})

export const submitProfile = asyncHandler(async (req, res) => {
  const profile = await getProfileOrFail(req.user._id)
  const payload = sanitizeProfilePayload(req.body ?? {})

  if (Object.keys(payload).length > 0) {
    validateProfilePayload({
      enrollmentId: payload.enrollmentId ?? profile.enrollmentId,
      department: payload.department ?? profile.department,
      semester: payload.semester ?? profile.semester,
      bio: payload.bio ?? profile.bio,
      skills: payload.skills ?? profile.skills,
    })
    Object.assign(profile, payload)
  }

  validateProfilePayload(profile.toObject())

  profile.status = 'submitted'
  profile.submittedAt = new Date()
  profile.reviewerComments = profile.reviewerComments ?? ''
  profile.reviewedBy = null
  profile.reviewedAt = null
  profile.completedAt = null
  await profile.save()

  await recordAuditEvent({
    req,
    action: 'PROFILE_SUBMITTED',
    entityType: 'StudentProfile',
    entityId: profile._id,
    changes: {
      status: 'submitted',
      submittedAt: profile.submittedAt,
    },
  })

  res.status(200).json({
    success: true,
    message: 'Profile submitted for review.',
    data: serializeProfile(profile, req.user),
  })
})

export const reviewProfile = asyncHandler(async (req, res) => {
  const { userId } = req.params
  const { decision, comments = '' } = req.body ?? {}

  if (!userId) {
    throw new AppError('userId is required.', 400)
  }

  const normalizedDecision = String(decision ?? '').trim().toLowerCase()
  const statusMap = {
    approve: 'approved',
    reject: 'rejected',
    under_review: 'under_review',
  }

  const nextStatus = statusMap[normalizedDecision]

  if (!nextStatus) {
    throw new AppError('decision must be approve, reject, or under_review.', 400)
  }

  if (!String(comments).trim()) {
    throw new AppError('comments are required.', 400)
  }

  const profile = await getProfileOrFail(userId)
  const before = profile.toObject()

  profile.status = nextStatus
  profile.reviewerComments = comments
  profile.reviewedBy = req.user._id
  profile.reviewedAt = new Date()
  if (nextStatus === 'approved') {
    profile.completedAt = new Date()
  }

  await profile.save()

  await recordAuditEvent({
    req,
    action: 'PROFILE_REVIEWED',
    entityType: 'StudentProfile',
    entityId: profile._id,
    changes: {
      before,
      after: profile.toObject(),
    },
  })

  if (nextStatus === 'approved') {
    try {
      await createNotification({
        userId: profile.userId,
        title: 'Profile approved',
        message: 'Your student profile has been approved.',
        type: 'success',
        link: '/profile',
        entityType: 'StudentProfile',
        entityId: profile._id,
        metadata: {
          reviewedBy: req.user._id,
        },
        dedupeKey: `profile:${profile._id}:approved`,
      })
    } catch (_error) {
      // Notification delivery must never block the review result.
    }
  }

  res.status(200).json({
    success: true,
    message: 'Profile review saved successfully.',
    data: serializeProfile(profile),
  })
})

export const getProfile = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({ userId: req.user._id })

  res.status(200).json({
    success: true,
    data: serializeProfile(profile, req.user),
  })
})

export const getProfileHistory = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({ userId: req.user._id })

  if (!profile) {
    return res.status(200).json({
      success: true,
      data: [],
    })
  }

  const history = await AuditLog.find({
    entityType: 'StudentProfile',
    entityId: profile._id,
  })
    .sort({ timestamp: -1, createdAt: -1 })
    .lean()

  res.status(200).json({
    success: true,
    data: history.map((entry) => ({
      id: entry._id,
      action: entry.action,
      entityId: entry.entityId,
      changes: entry.changes,
      ipAddress: entry.ipAddress,
      userAgent: entry.userAgent,
      timestamp: entry.timestamp ?? entry.createdAt,
      userId: entry.userId,
    })),
  })
})
