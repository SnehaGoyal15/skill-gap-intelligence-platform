import SkillEvidence from '../models/SkillEvidence.js'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { recordAuditEvent } from '../utils/auditLogger.js'
import { sanitizeText } from '../utils/sanitize.js'
import { createNotification } from '../services/notificationService.js'
import { applyFilters, applySearch, buildPaginationMeta, normalizePaginationParams, paginate } from '../utils/pagination.js'

const SKILL_STATUSES = ['pending', 'verified', 'rejected']
const MAX_FILE_SIZE = 50 * 1024 * 1024

function normalizeStatus(status) {
  return String(status ?? '').trim().toLowerCase()
}

function normalizeFileName(fileName, fallback = 'document.pdf') {
  const cleaned = String(fileName ?? '').trim()
  return cleaned || fallback
}

function inferFileName(fileUrl, fallback = 'document.pdf') {
  const rawValue = String(fileUrl ?? '').trim()
  if (!rawValue) {
    return fallback
  }

  if (rawValue.startsWith('data:')) {
    return fallback
  }

  try {
    const pathname = new URL(rawValue).pathname
    const decoded = pathname.split('/').filter(Boolean).pop()
    return decoded ? decodeURIComponent(decoded) : fallback
  } catch (_error) {
    const decoded = rawValue.split('/').filter(Boolean).pop()
    return decoded || fallback
  }
}

function parseStoredFile(fileUrl) {
  const rawValue = String(fileUrl ?? '').trim()
  if (!rawValue) {
    return null
  }

  if (rawValue.startsWith('data:')) {
    const separatorIndex = rawValue.indexOf(',')
    if (separatorIndex === -1) {
      return null
    }

    const meta = rawValue.slice(5, separatorIndex)
    const mimeType = meta.split(';')[0] || 'application/octet-stream'
    const base64Value = rawValue.slice(separatorIndex + 1)

    return {
      mimeType,
      buffer: Buffer.from(base64Value, 'base64'),
    }
  }

  return {
    remoteUrl: rawValue,
  }
}

function serializeSkill(skill) {
  if (!skill) {
    return null
  }

  const verificationStatus = normalizeStatus(skill.verificationStatus) || 'pending'
  const user = skill.userId
  const studentName =
    typeof user === 'object' && user !== null
      ? user.fullName ?? user.name ?? user.email ?? String(user._id ?? '')
      : String(user ?? '')
  const studentEmail = typeof user === 'object' && user !== null ? user.email ?? '' : ''
  const verifier = skill.verifiedBy
  const verifiedByName =
    typeof verifier === 'object' && verifier !== null
      ? verifier.fullName ?? verifier.name ?? verifier.email ?? String(verifier._id ?? '')
      : String(verifier ?? '')

  return {
    id: skill._id,
    userId: skill.userId,
    studentName,
    studentEmail,
    skillName: skill.skillName,
    proficiencyLevel: skill.proficiencyLevel,
    evidenceType: skill.evidenceType,
    description: skill.description,
    fileUrl: skill.fileUrl,
    fileName: skill.fileName ?? inferFileName(skill.fileUrl, `${skill.skillName || 'document'}.pdf`),
    verificationStatus,
    verifiedBy: skill.verifiedBy,
    verifiedByName,
    verifiedAt: skill.verifiedAt,
    verificationComment: skill.verificationComment,
    createdAt: skill.createdAt,
    updatedAt: skill.updatedAt,
  }
}

function canEditSkill(user, skill) {
  return String(skill.userId) === String(user?._id)
}

export const addSkill = asyncHandler(async (req, res) => {
  const { skillName, proficiencyLevel, evidenceType, description = '', fileUrl = '', fileName = '' } = req.body ?? {}

  if (!skillName || !proficiencyLevel || !evidenceType) {
    throw new AppError('skillName, proficiencyLevel, and evidenceType are required.', 400)
  }

  const resolvedFileUrl = String(fileUrl ?? '').trim()
  const resolvedFileName = normalizeFileName(fileName, inferFileName(resolvedFileUrl, `${String(skillName).trim() || 'document'}.pdf`))
  const storedFile = parseStoredFile(resolvedFileUrl)

  if (storedFile?.buffer && storedFile.buffer.length > MAX_FILE_SIZE) {
    throw new AppError('Evidence file must be 50MB or smaller.', 413)
  }

  const skill = await SkillEvidence.create({
    userId: req.user._id,
    skillName: sanitizeText(skillName),
    proficiencyLevel,
    evidenceType: sanitizeText(evidenceType),
    description: sanitizeText(description),
    fileUrl: resolvedFileUrl,
    fileName: resolvedFileName,
    verificationStatus: 'pending',
    verifiedBy: null,
    verifiedAt: null,
    verificationComment: '',
  })

  await recordAuditEvent({
    req,
    action: 'SKILL_CREATED',
    entityType: 'SkillEvidence',
    entityId: skill._id,
    changes: {
      skillName: skill.skillName,
      proficiencyLevel: skill.proficiencyLevel,
      evidenceType: skill.evidenceType,
      verificationStatus: skill.verificationStatus,
    },
  })

  res.status(201).json({
    success: true,
    message: 'Skill evidence created successfully.',
    data: serializeSkill(skill),
  })
})

export const getMySkills = asyncHandler(async (req, res) => {
  const { page, limit, sortBy, sortOrder } = normalizePaginationParams(req.query ?? {})
  const { status = '', skillName = '', search = '' } = req.query ?? {}
  const query = SkillEvidence.find({ userId: req.user._id })
    .populate('userId', 'fullName email role')
    .populate('verifiedBy', 'fullName email role')

  applyFilters(query, {
    verificationStatus: status ? String(status).split(',').map((value) => normalizeStatus(value)) : undefined,
  })
  applySearch(query, ['skillName', 'description', 'evidenceType'], search || skillName)

  const { docs: skills, pagination } = await paginate(query, page, limit, sortBy, sortOrder)

  res.status(200).json({
    success: true,
    data: skills.map(serializeSkill),
    pagination: buildPaginationMeta(pagination.page, pagination.limit, pagination.total),
  })
})

export const getAllSkills = asyncHandler(async (req, res) => {
  const { page, limit, sortBy, sortOrder } = normalizePaginationParams(req.query ?? {})
  const { status, evidenceType, q, userId, verifiedBy, skillName, search } = req.query ?? {}
  const query = SkillEvidence.find()
    .populate('userId', 'fullName email role')
    .populate('verifiedBy', 'fullName email role')

  const statuses = String(status ?? '')
    .split(',')
    .map((value) => normalizeStatus(value))
    .filter((value) => SKILL_STATUSES.includes(value))

  applyFilters(query, {
    verificationStatus: statuses.length > 0 ? statuses : undefined,
    evidenceType,
    userId,
    verifiedBy,
  })

  applySearch(query, ['skillName', 'description', 'evidenceType'], search || skillName || q)

  const { docs: skills, pagination } = await paginate(query, page, limit, sortBy, sortOrder)

  res.status(200).json({
    success: true,
    data: skills.map(serializeSkill),
    pagination: buildPaginationMeta(pagination.page, pagination.limit, pagination.total),
  })
})

export const getPendingSkills = asyncHandler(async (req, res) => {
  const { page, limit, sortBy, sortOrder } = normalizePaginationParams(req.query ?? {})
  const query = SkillEvidence.find({ verificationStatus: 'pending' })
    .populate('userId', 'fullName email role')
    .sort({ createdAt: -1 })

  const { docs: skills, pagination } = await paginate(query, page, limit, sortBy, sortOrder)

  res.status(200).json({
    success: true,
    data: skills.map(serializeSkill),
    pagination: buildPaginationMeta(pagination.page, pagination.limit, pagination.total),
  })
})

export const updateSkill = asyncHandler(async (req, res) => {
  const skill = req.resource ?? (await SkillEvidence.findById(req.params.id))

  if (!skill) {
    throw new AppError('Skill not found.', 404)
  }

  if (!canEditSkill(req.user, skill)) {
    throw new AppError('You are not allowed to update this skill.', 403)
  }

  if (normalizeStatus(skill.verificationStatus) !== 'pending') {
    throw new AppError('Only pending skill evidence can be updated.', 400)
  }

  const before = skill.toObject()
  const allowedFields = ['skillName', 'proficiencyLevel', 'evidenceType', 'description', 'fileUrl', 'fileName']

  for (const field of allowedFields) {
    if (req.body?.[field] !== undefined) {
      if (['skillName', 'evidenceType', 'description'].includes(field)) {
        skill[field] = sanitizeText(req.body[field])
      } else if (field === 'fileName') {
        skill[field] = normalizeFileName(req.body[field], skill.fileName ?? inferFileName(skill.fileUrl, `${skill.skillName || 'document'}.pdf`))
      } else {
        skill[field] = String(req.body[field] ?? '').trim()
      }
    }
  }

  await skill.save()
  await recordAuditEvent({
    req,
    action: 'SKILL_UPDATED',
    entityType: 'SkillEvidence',
    entityId: skill._id,
    changes: {
      before: {
        skillName: before.skillName,
        proficiencyLevel: before.proficiencyLevel,
        evidenceType: before.evidenceType,
        description: before.description,
        fileUrl: before.fileUrl,
        verificationStatus: before.verificationStatus,
      },
      after: {
        skillName: skill.skillName,
        proficiencyLevel: skill.proficiencyLevel,
        evidenceType: skill.evidenceType,
        description: skill.description,
        fileUrl: skill.fileUrl,
        verificationStatus: skill.verificationStatus,
      },
    },
  })

  res.status(200).json({
    success: true,
    message: 'Skill updated successfully.',
    data: serializeSkill(skill),
  })
})

export const deleteSkill = asyncHandler(async (req, res) => {
  const skill = req.resource ?? (await SkillEvidence.findById(req.params.id))

  if (!skill) {
    throw new AppError('Skill not found.', 404)
  }

  const isOwner = String(skill.userId) === String(req.user._id)
  const isAdmin = req.user.role === 'Admin'

  if (!isOwner && !isAdmin) {
    throw new AppError('You are not allowed to delete this skill.', 403)
  }

  await skill.deleteOne()
  await recordAuditEvent({
    req,
    action: 'SKILL_DELETED',
    entityType: 'SkillEvidence',
    entityId: skill._id,
    changes: {
      skillName: skill.skillName,
      proficiencyLevel: skill.proficiencyLevel,
      evidenceType: skill.evidenceType,
      verificationStatus: skill.verificationStatus,
    },
  })

  res.status(200).json({
    success: true,
    message: 'Skill deleted successfully.',
  })
})

export const verifySkill = asyncHandler(async (req, res) => {
  const { verificationStatus, verificationComment = '' } = req.body ?? {}

  const nextStatus = normalizeStatus(verificationStatus)

  if (!['verified', 'rejected'].includes(nextStatus)) {
    throw new AppError('verificationStatus must be verified or rejected.', 400)
  }

  const skill = req.resource ?? (await SkillEvidence.findById(req.params.id))

  if (!skill) {
    throw new AppError('Skill not found.', 404)
  }

  const before = skill.toObject()

  skill.verificationStatus = nextStatus
  skill.verifiedBy = req.user._id
  skill.verifiedAt = new Date()
  skill.verificationComment = String(verificationComment).trim()

  await skill.save()
  await recordAuditEvent({
    req,
    action: 'SKILL_VERIFICATION_DECISION',
    entityType: 'SkillEvidence',
    entityId: skill._id,
    changes: {
      before: {
        verificationStatus: before.verificationStatus,
        verificationComment: before.verificationComment,
      },
      after: {
        verificationStatus: skill.verificationStatus,
        verificationComment: skill.verificationComment,
      },
      verifiedBy: req.user._id,
      verifiedAt: skill.verifiedAt,
    },
  })

  if (nextStatus === 'verified') {
    try {
      await createNotification({
        userId: skill.userId,
        title: 'Skill verified',
        message: `${skill.skillName} has been verified by a mentor.`,
        type: 'success',
        link: '/skills',
        entityType: 'SkillEvidence',
        entityId: skill._id,
        metadata: {
          verifiedBy: req.user._id,
          verificationStatus: nextStatus,
        },
        dedupeKey: `skill:${skill._id}:verified:${nextStatus}`,
      })
    } catch (_error) {
      // Notification delivery must never block the verification result.
    }
  }

  res.status(200).json({
    success: true,
    message: 'Skill verification updated successfully.',
    data: serializeSkill(skill),
  })
})

export const downloadSkillEvidence = asyncHandler(async (req, res) => {
  const skill = await SkillEvidence.findById(req.params.id)

  if (!skill) {
    throw new AppError('Skill not found.', 404)
  }

  const isOwner = String(skill.userId) === String(req.user._id)
  const isPrivileged = ['Admin', 'Mentor'].includes(req.user.role)

  if (!isOwner && !isPrivileged) {
    throw new AppError('You are not allowed to view this file.', 403)
  }

  const storedFile = parseStoredFile(skill.fileUrl)

  if (!storedFile) {
    throw new AppError('No file is attached to this skill evidence.', 404)
  }

  if (storedFile.remoteUrl) {
    res.redirect(storedFile.remoteUrl)
    return
  }

  if (storedFile.buffer.length > MAX_FILE_SIZE) {
    throw new AppError('Evidence file is too large to download.', 413)
  }

  const safeFileName = normalizeFileName(
    skill.fileName,
    inferFileName(skill.fileUrl, `${String(skill.skillName || 'skill-evidence').trim()}.pdf`),
  ).replace(/"/g, '')

  res.setHeader('Content-Type', storedFile.mimeType || 'application/pdf')
  res.setHeader('Content-Disposition', `inline; filename="${safeFileName}"`)
  res.setHeader('Content-Length', storedFile.buffer.length)
  res.status(200).send(storedFile.buffer)
})
