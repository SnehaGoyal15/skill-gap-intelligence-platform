import StudentProfile from '../models/StudentProfile.js'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { recordAuditEvent } from '../utils/auditLogger.js'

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
    skills: profile.skills,
    bio: profile.bio,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  }
}

function extractProfileFields(body = {}) {
  const allowedFields = ['enrollmentId', 'department', 'semester', 'skills', 'bio']
  const updates = {}

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      updates[field] = body[field]
    }
  }

  return updates
}

export const getMyStudentProfile = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({ userId: req.user._id })

  res.status(200).json({
    success: true,
    data: serializeProfile(profile, req.user),
  })
})

export const getStudentProfileById = asyncHandler(async (req, res) => {
  const profile = req.resource ?? (await StudentProfile.findById(req.params.id))

  if (!profile) {
    throw new AppError('Student profile not found.', 404)
  }

  res.status(200).json({
    success: true,
    data: serializeProfile(profile),
  })
})

export const upsertMyStudentProfile = asyncHandler(async (req, res) => {
  const updates = extractProfileFields(req.body ?? {})
  const existingProfile = await StudentProfile.findOne({ userId: req.user._id })
  const before = existingProfile ? existingProfile.toObject() : null

  if (existingProfile) {
    Object.assign(existingProfile, updates)
    await existingProfile.save()

    await recordAuditEvent({
      req,
      action: 'STUDENT_PROFILE_UPDATED',
      entityType: 'StudentProfile',
      entityId: existingProfile._id,
      changes: {
        before,
        after: existingProfile.toObject(),
      },
    })

    return res.status(200).json({
      success: true,
      message: 'Student profile updated successfully.',
      data: serializeProfile(existingProfile, req.user),
    })
  }

  if (!updates.enrollmentId || !updates.department || !updates.semester) {
    throw new AppError('enrollmentId, department, and semester are required.', 400)
  }

  const profile = await StudentProfile.create({
    userId: req.user._id,
    ...updates,
  })

  await recordAuditEvent({
    req,
    action: 'STUDENT_PROFILE_CREATED',
    entityType: 'StudentProfile',
    entityId: profile._id,
    changes: profile.toObject(),
  })

  res.status(201).json({
    success: true,
    message: 'Student profile created successfully.',
    data: serializeProfile(profile, req.user),
  })
})

export const updateStudentProfile = asyncHandler(async (req, res) => {
  const profile = req.resource ?? (await StudentProfile.findById(req.params.id))

  if (!profile) {
    throw new AppError('Student profile not found.', 404)
  }

  const updates = extractProfileFields(req.body ?? {})
  const before = profile.toObject()

  Object.assign(profile, updates)
  await profile.save()

  await recordAuditEvent({
    req,
    action: 'STUDENT_PROFILE_UPDATED',
    entityType: 'StudentProfile',
    entityId: profile._id,
    changes: {
      before,
      after: profile.toObject(),
    },
  })

  res.status(200).json({
    success: true,
    message: 'Student profile updated successfully.',
    data: serializeProfile(profile),
  })
})

export const deleteStudentProfile = asyncHandler(async (req, res) => {
  const profile = req.resource ?? (await StudentProfile.findById(req.params.id))

  if (!profile) {
    throw new AppError('Student profile not found.', 404)
  }

  await profile.deleteOne()
  await recordAuditEvent({
    req,
    action: 'STUDENT_PROFILE_DELETED',
    entityType: 'StudentProfile',
    entityId: profile._id,
    changes: profile.toObject(),
  })

  res.status(200).json({
    success: true,
    message: 'Student profile deleted successfully.',
  })
})
