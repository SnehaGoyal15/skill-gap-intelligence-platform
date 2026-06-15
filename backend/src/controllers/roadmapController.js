import Roadmap from '../models/Roadmap.js'
import GapAnalysis from '../models/GapAnalysis.js'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { recordAuditEvent } from '../utils/auditLogger.js'
import { generateRoadmapFromGapAnalysis, computeRoadmapProgress } from '../services/roadmapService.js'
import {
  createNotification,
  syncDeadlineReminderNotifications,
} from '../services/notificationService.js'

function serializeTask(task) {
  if (!task) {
    return null
  }

  return {
    id: task._id,
    title: task.title,
    completed: task.completed,
  }
}

function serializeMilestone(milestone) {
  if (!milestone) {
    return null
  }

  const tasks = (milestone.tasks ?? []).map(serializeTask)

  return {
    id: milestone._id,
    title: milestone.title,
    description: milestone.description,
    category: milestone.category,
    skills: milestone.skills ?? [],
    tasks,
    deadline: milestone.deadline,
    completed: milestone.completed,
    progress: tasks.length ? Math.round((tasks.filter((task) => task.completed).length / tasks.length) * 100) : 0,
  }
}

function serializeRoadmap(roadmap) {
  if (!roadmap) {
    return null
  }

  const milestones = (roadmap.milestones ?? []).map(serializeMilestone)
  const overallProgress = computeRoadmapProgress(milestones)

  return {
    id: roadmap._id,
    userId: roadmap.userId,
    gapAnalysisId: roadmap.gapAnalysisId,
    milestones,
    overallProgress,
    startedAt: roadmap.startedAt,
    completedAt: overallProgress >= 100 ? roadmap.completedAt ?? new Date() : roadmap.completedAt ?? null,
    createdAt: roadmap.createdAt,
    updatedAt: roadmap.updatedAt,
  }
}

function resolveToggleValue(currentValue, requestedValue) {
  if (requestedValue === undefined || requestedValue === null) {
    return !currentValue
  }

  if (typeof requestedValue === 'string') {
    if (requestedValue.toLowerCase() === 'toggle') {
      return !currentValue
    }
    if (requestedValue.toLowerCase() === 'true') {
      return true
    }
    if (requestedValue.toLowerCase() === 'false') {
      return false
    }
  }

  return Boolean(requestedValue)
}

function markCompletionState(roadmap) {
  const milestones = roadmap.milestones ?? []
  const overallProgress = computeRoadmapProgress(milestones)
  roadmap.overallProgress = overallProgress
  roadmap.completedAt = overallProgress >= 100 ? roadmap.completedAt ?? new Date() : null
}

async function findCurrentRoadmapForUser(userId) {
  return Roadmap.findOne({ userId }).sort({ createdAt: -1 })
}

function escapePdfText(value) {
  return String(value ?? '')
    .replaceAll('\\', '\\\\')
    .replaceAll('(', '\\(')
    .replaceAll(')', '\\)')
}

function buildPdf(lines) {
  const contentLines = [
    `BT /F1 16 Tf 50 780 Td (${escapePdfText('SGIP Roadmap')}) Tj ET`,
    ...lines.map((line, index) => `BT /F1 11 Tf 50 ${744 - index * 16} Td (${escapePdfText(line)}) Tj ET`),
  ]
  const contentStream = contentLines.join('\n')

  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj\n',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n',
    `5 0 obj << /Length ${Buffer.byteLength(contentStream, 'utf8')} >> stream\n${contentStream}\nendstream endobj\n`,
  ]

  let pdf = '%PDF-1.4\n'
  const offsets = ['0000000000 65535 f \n']

  for (const object of objects) {
    offsets.push(`${String(Buffer.byteLength(pdf, 'utf8')).padStart(10, '0')} 00000 n \n`)
    pdf += object
  }

  const xrefStart = Buffer.byteLength(pdf, 'utf8')
  pdf += `xref\n0 ${offsets.length}\n${offsets.join('')}trailer << /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`

  return Buffer.from(pdf, 'utf8')
}

export const generateRoadmap = asyncHandler(async (req, res) => {
  const { gapAnalysisId } = req.body ?? {}

  if (!gapAnalysisId) {
    throw new AppError('gapAnalysisId is required.', 400)
  }

  const analysis = await GapAnalysis.findById(gapAnalysisId)

  if (!analysis) {
    throw new AppError('Gap analysis not found.', 404)
  }

  const isOwner = String(analysis.userId) === String(req.user._id)
  const isAdmin = req.user.role === 'Admin'

  if (!isOwner && !isAdmin) {
    throw new AppError('You are not allowed to generate a roadmap from this analysis.', 403)
  }

  const roadmapData = generateRoadmapFromGapAnalysis(analysis)

  const roadmap = await Roadmap.findOneAndUpdate(
    { userId: req.user._id, gapAnalysisId: analysis._id },
    {
      userId: req.user._id,
      gapAnalysisId: analysis._id,
      milestones: roadmapData.milestones,
      overallProgress: roadmapData.overallProgress,
      startedAt: roadmapData.startedAt,
      completedAt: roadmapData.completedAt,
    },
    { new: true, upsert: true, runValidators: true },
  )

  await recordAuditEvent({
    req,
    action: 'ROADMAP_GENERATED',
    entityType: 'Roadmap',
    entityId: roadmap._id,
    changes: {
      gapAnalysisId: analysis._id,
      milestoneCount: roadmap.milestones?.length ?? 0,
      overallProgress: roadmap.overallProgress,
    },
  })

  try {
    await createNotification({
      userId: req.user._id,
      title: 'New roadmap generated',
      message: `A new roadmap for ${analysis.roleTitle ?? 'your role'} is ready to review.`,
      type: 'success',
      link: '/roadmap',
      entityType: 'Roadmap',
      entityId: roadmap._id,
      metadata: {
        gapAnalysisId: analysis._id,
        roleTitle: analysis.roleTitle,
      },
      dedupeKey: `roadmap:${roadmap._id}:generated`,
    })

    await syncDeadlineReminderNotifications({ userId: req.user._id, roadmap })
  } catch (_error) {
    // Notification delivery must never block roadmap generation.
  }

  res.status(201).json({
    success: true,
    message: 'Roadmap generated successfully.',
    data: serializeRoadmap(roadmap),
  })
})

export const getMyRoadmap = asyncHandler(async (req, res) => {
  const roadmap = await findCurrentRoadmapForUser(req.user._id)

  if (roadmap) {
    try {
      await syncDeadlineReminderNotifications({ userId: req.user._id, roadmap })
    } catch (_error) {
      // Reminder syncing must never block roadmap retrieval.
    }
  }

  res.status(200).json({
    success: true,
    data: roadmap ? serializeRoadmap(roadmap) : null,
  })
})

export const exportMyRoadmapPdf = asyncHandler(async (req, res) => {
  const roadmap = await findCurrentRoadmapForUser(req.user._id)

  if (!roadmap) {
    throw new AppError('No roadmap found to export.', 404)
  }

  const serialized = serializeRoadmap(roadmap)
  const lines = [
    `Role / analysis: ${serialized.gapAnalysisId ?? 'N/A'}`,
    `Overall progress: ${serialized.overallProgress ?? 0}%`,
    `Milestones: ${serialized.milestones?.length ?? 0}`,
    '',
    ...(serialized.milestones ?? []).flatMap((milestone, index) => [
      `${index + 1}. ${milestone.title} (${milestone.completed ? 'complete' : 'in progress'})`,
      `   Deadline: ${milestone.deadline ? new Date(milestone.deadline).toLocaleDateString() : 'N/A'}`,
      `   ${milestone.description ?? ''}`,
      ...((milestone.tasks ?? []).map((task) => `   - [${task.completed ? 'x' : ' '}] ${task.title}`)),
      '',
    ]),
  ].filter(Boolean)

  const pdf = buildPdf(lines)

  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', 'attachment; filename="roadmap.pdf"')
  res.status(200).send(pdf)
})

export const updateMilestone = asyncHandler(async (req, res) => {
  const { milestoneId } = req.params
  const { completed } = req.body ?? {}

  const roadmap = await Roadmap.findOne({
    userId: req.user._id,
    'milestones._id': milestoneId,
  })

  if (!roadmap) {
    throw new AppError('Roadmap not found.', 404)
  }

  const milestone = roadmap.milestones.id(milestoneId)

  if (!milestone) {
    throw new AppError('Milestone not found.', 404)
  }

  const nextCompleted = resolveToggleValue(milestone.completed, completed)
  milestone.completed = nextCompleted
  milestone.tasks.forEach((task) => {
    task.completed = nextCompleted
  })

  roadmap.milestones.forEach((entry) => {
    entry.completed = entry.tasks.every((task) => task.completed)
  })

  markCompletionState(roadmap)
  await roadmap.save()

  await recordAuditEvent({
    req,
    action: 'ROADMAP_MILESTONE_UPDATED',
    entityType: 'Roadmap',
    entityId: roadmap._id,
    changes: {
      milestoneId,
      completed: milestone.completed,
      progress: roadmap.overallProgress,
    },
  })

  try {
    await syncDeadlineReminderNotifications({ userId: req.user._id, roadmap })
  } catch (_error) {
    // Reminder syncing must never block milestone updates.
  }

  res.status(200).json({
    success: true,
    message: 'Milestone updated successfully.',
    data: serializeRoadmap(roadmap),
  })
})

export const updateTask = asyncHandler(async (req, res) => {
  const { milestoneId, taskId } = req.params
  const { completed } = req.body ?? {}

  const roadmap = await Roadmap.findOne({
    userId: req.user._id,
    'milestones._id': milestoneId,
  })

  if (!roadmap) {
    throw new AppError('Roadmap not found.', 404)
  }

  const milestone = roadmap.milestones.id(milestoneId)

  if (!milestone) {
    throw new AppError('Milestone not found.', 404)
  }

  const task = milestone.tasks.id(taskId)

  if (!task) {
    throw new AppError('Task not found.', 404)
  }

  task.completed = resolveToggleValue(task.completed, completed)
  milestone.completed = milestone.tasks.every((entry) => entry.completed)

  roadmap.milestones.forEach((entry) => {
    entry.completed = entry.tasks.every((entryTask) => entryTask.completed)
  })

  markCompletionState(roadmap)
  await roadmap.save()

  await recordAuditEvent({
    req,
    action: 'ROADMAP_TASK_UPDATED',
    entityType: 'Roadmap',
    entityId: roadmap._id,
    changes: {
      milestoneId,
      taskId,
      completed: task.completed,
      progress: roadmap.overallProgress,
    },
  })

  try {
    await syncDeadlineReminderNotifications({ userId: req.user._id, roadmap })
  } catch (_error) {
    // Reminder syncing must never block task updates.
  }

  res.status(200).json({
    success: true,
    message: 'Task updated successfully.',
    data: serializeRoadmap(roadmap),
  })
})
