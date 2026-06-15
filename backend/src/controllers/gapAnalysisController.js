import GapAnalysis from '../models/GapAnalysis.js'
import CareerRole from '../models/CareerRole.js'
import SkillEvidence from '../models/SkillEvidence.js'
import StudentProfile from '../models/StudentProfile.js'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { recordAuditEvent } from '../utils/auditLogger.js'
import { calculateMatchScore } from '../services/scoringService.js'
import { roadmapRecommendation } from '../services/aiService.js'
import { getScoringWeights } from '../services/systemSettingsService.js'
import { buildPaginationMeta, normalizePaginationParams, paginate } from '../utils/pagination.js'

function serializeAnalysis(analysis) {
  if (!analysis) {
    return null
  }

  return {
    id: analysis._id,
    userId: analysis.userId,
    roleId: analysis.roleId,
    roleTitle: analysis.roleTitle,
    department: analysis.department,
    currentSkillsMatched: analysis.currentSkillsMatched,
    missingSkills: analysis.missingSkills,
    skillGaps: analysis.skillGaps,
    componentScores: analysis.componentScores,
    matchScore: analysis.matchScore,
    recommendations: analysis.recommendations,
    aiRecommendations: analysis.aiRecommendations,
    aiMetadata: analysis.aiMetadata,
    scoreWeights: analysis.scoreWeights,
    profileSnapshot: analysis.profileSnapshot,
    calculatedAt: analysis.calculatedAt,
    createdAt: analysis.createdAt,
    updatedAt: analysis.updatedAt,
  }
}

async function buildAnalysisResult(userId, roleId) {
  const role = await CareerRole.findById(roleId)

  if (!role) {
    throw new AppError('Role not found.', 404)
  }

  const [skills, profile] = await Promise.all([
    SkillEvidence.find({ userId }),
    StudentProfile.findOne({ userId }),
  ])

  const scoringWeights = await getScoringWeights()
  const result = calculateMatchScore(skills, role.requiredSkills ?? [], profile, scoringWeights)
  const aiResult = await roadmapRecommendation(result.missingSkills ?? [], {
    user: { _id: userId, status: 'Active' },
    interests: `${role.title} ${role.department}`,
  })

  return {
    roleId: role._id,
    roleTitle: role.title,
    department: role.department,
    ...result,
    aiRecommendations: aiResult.recommendations,
    aiMetadata: aiResult.aiMetadata,
  }
}

export const runAnalysis = asyncHandler(async (req, res) => {
  const { roleId } = req.body ?? {}

  if (!roleId) {
    throw new AppError('roleId is required.', 400)
  }

  const result = await buildAnalysisResult(req.user._id, roleId)

  await recordAuditEvent({
    req,
    action: 'GAP_ANALYSIS_RUN',
    entityType: 'GapAnalysis',
    entityId: roleId,
    changes: {
      roleId,
      roleTitle: result.roleTitle,
      department: result.department,
      matchScore: result.matchScore,
      aiRecommendations: result.aiRecommendations?.length ?? 0,
    },
  })

  res.status(200).json({
    success: true,
    data: result,
  })
})

export const saveAnalysis = asyncHandler(async (req, res) => {
  const { roleId } = req.body ?? {}

  if (!roleId) {
    throw new AppError('roleId is required.', 400)
  }

  const result = await buildAnalysisResult(req.user._id, roleId)

  const analysis = await GapAnalysis.create({
    userId: req.user._id,
    roleId: result.roleId,
    roleTitle: result.roleTitle,
    department: result.department,
    currentSkillsMatched: result.currentSkillsMatched,
    missingSkills: result.missingSkills,
    skillGaps: result.skillGaps,
    componentScores: result.componentScores,
    matchScore: result.matchScore,
    recommendations: result.recommendations,
    aiRecommendations: result.aiRecommendations,
    aiMetadata: result.aiMetadata,
    scoreWeights: result.scoreWeights,
    profileSnapshot: result.profileSnapshot,
    calculatedAt: result.calculatedAt,
  })

  await recordAuditEvent({
    req,
    action: 'GAP_ANALYSIS_SAVED',
    entityType: 'GapAnalysis',
    entityId: analysis._id,
    changes: {
      roleId: analysis.roleId,
      roleTitle: analysis.roleTitle,
      department: analysis.department,
      matchScore: analysis.matchScore,
    },
  })

  res.status(201).json({
    success: true,
    message: 'Analysis saved successfully.',
    data: serializeAnalysis(analysis),
  })
})

export const getMyAnalyses = asyncHandler(async (req, res) => {
  const { page, limit, sortBy, sortOrder } = normalizePaginationParams(req.query ?? {})
  const query = GapAnalysis.find({ userId: req.user._id })
  const { docs: analyses, pagination } = await paginate(query, page, limit, sortBy, sortOrder)

  res.status(200).json({
    success: true,
    data: analyses.map(serializeAnalysis),
    pagination: buildPaginationMeta(pagination.page, pagination.limit, pagination.total),
  })
})

export const getAllAnalyses = asyncHandler(async (req, res) => {
  const { page, limit, sortBy, sortOrder } = normalizePaginationParams(req.query ?? {})
  const query = GapAnalysis.find()
  const { docs: analyses, pagination } = await paginate(query, page, limit, sortBy, sortOrder)

  res.status(200).json({
    success: true,
    data: analyses.map(serializeAnalysis),
    pagination: buildPaginationMeta(pagination.page, pagination.limit, pagination.total),
  })
})

export const getAnalysisById = asyncHandler(async (req, res) => {
  const analysis = await GapAnalysis.findById(req.params.id)

  if (!analysis) {
    throw new AppError('Analysis not found.', 404)
  }

  const isOwner = String(analysis.userId) === String(req.user._id)
  const isAdmin = req.user.role === 'Admin'

  if (!isOwner && !isAdmin) {
    throw new AppError('You are not allowed to view this analysis.', 403)
  }

  res.status(200).json({
    success: true,
    data: serializeAnalysis(analysis),
  })
})

export const deleteAnalysis = asyncHandler(async (req, res) => {
  const analysis = req.resource ?? (await GapAnalysis.findById(req.params.id))

  if (!analysis) {
    throw new AppError('Analysis not found.', 404)
  }

  const isOwner = String(analysis.userId) === String(req.user._id)
  if (!isOwner) {
    throw new AppError('You are not allowed to delete this analysis.', 403)
  }

  await analysis.deleteOne()
  await recordAuditEvent({
    req,
    action: 'GAP_ANALYSIS_DELETED',
    entityType: 'GapAnalysis',
    entityId: analysis._id,
    changes: {
      roleId: analysis.roleId,
      matchScore: analysis.matchScore,
    },
  })

  res.status(200).json({
    success: true,
    message: 'Analysis deleted successfully.',
  })
})
