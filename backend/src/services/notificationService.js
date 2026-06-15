import Notification from '../models/Notification.js'
import AppError from '../utils/AppError.js'
import { buildPaginationMeta } from '../utils/pagination.js'

const DEFAULT_LIMIT = 10
const DEADLINE_REMINDER_DAYS = 3

function normalizeReadFilter(read) {
  if (read === undefined || read === null || read === '') {
    return null
  }

  const normalized = String(read).trim().toLowerCase()
  if (['true', '1', 'read', 'yes'].includes(normalized)) {
    return true
  }

  if (['false', '0', 'unread', 'no'].includes(normalized)) {
    return false
  }

  return null
}

function buildLink({ link, entityType, entityId }) {
  if (link) {
    return link
  }

  if (!entityType || !entityId) {
    return ''
  }

  const entity = String(entityType).trim().toLowerCase()

  if (entity.includes('roadmap')) {
    return '/roadmap'
  }

  if (entity.includes('profile')) {
    return '/profile'
  }

  if (entity.includes('skill')) {
    return '/skills'
  }

  if (entity.includes('analysis')) {
    return '/gap-analysis'
  }

  return '/dashboard'
}

function serializeNotification(notification) {
  if (!notification) {
    return null
  }

  return {
    id: notification._id,
    userId: notification.userId,
    title: notification.title,
    message: notification.message,
    type: notification.type,
    read: notification.read,
    readAt: notification.readAt,
    link: notification.link,
    entityType: notification.entityType,
    entityId: notification.entityId,
    metadata: notification.metadata,
    createdAt: notification.createdAt,
    updatedAt: notification.updatedAt,
  }
}

export async function createNotification({
  userId,
  title,
  message,
  type = 'info',
  link = '',
  entityType = '',
  entityId = null,
  metadata = {},
  dedupeKey = '',
}) {
  if (!userId) {
    throw new AppError('userId is required.', 400)
  }

  if (!title || !message) {
    throw new AppError('title and message are required.', 400)
  }

  const payload = {
    userId,
    title: String(title).trim(),
    message: String(message).trim(),
    type,
    link: buildLink({ link, entityType, entityId }),
    entityType: String(entityType ?? '').trim(),
    entityId,
    metadata,
    dedupeKey: String(dedupeKey ?? '').trim(),
  }

  if (payload.dedupeKey) {
    const existing = await Notification.findOne({ userId, dedupeKey: payload.dedupeKey })
    if (existing) {
      existing.title = payload.title
      existing.message = payload.message
      existing.type = payload.type
      existing.link = payload.link
      existing.entityType = payload.entityType
      existing.entityId = payload.entityId
      existing.metadata = payload.metadata

      if (!existing.read) {
        await existing.save()
      } else {
        await existing.save()
      }

      return serializeNotification(existing)
    }
  }

  const notification = await Notification.create(payload)
  return serializeNotification(notification)
}

export async function getNotificationsForUser({ userId, page = 1, limit = DEFAULT_LIMIT, read = null }) {
  const currentPage = Math.max(1, Number.parseInt(page, 10) || 1)
  const currentLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || DEFAULT_LIMIT))
  const filter = { userId }

  const normalizedRead = normalizeReadFilter(read)
  if (normalizedRead !== null) {
    filter.read = normalizedRead
  }

  const [items, total] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * currentLimit)
      .limit(currentLimit)
      .lean(),
    Notification.countDocuments(filter),
  ])

  return {
    items: items.map(serializeNotification),
    pagination: buildPaginationMeta(currentPage, currentLimit, total),
  }
}

export async function getUnreadCountForUser(userId) {
  return Notification.countDocuments({ userId, read: false })
}

export async function markNotificationRead(userId, notificationId) {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { $set: { read: true, readAt: new Date() } },
    { new: true },
  )

  if (!notification) {
    throw new AppError('Notification not found.', 404)
  }

  return serializeNotification(notification)
}

export async function markAllNotificationsRead(userId) {
  await Notification.updateMany(
    { userId, read: false },
    { $set: { read: true, readAt: new Date() } },
  )

  return getNotificationsForUser({ userId, page: 1, limit: DEFAULT_LIMIT })
}

export async function deleteUserNotification(userId, notificationId) {
  const notification = await Notification.findOneAndDelete({ _id: notificationId, userId })

  if (!notification) {
    throw new AppError('Notification not found.', 404)
  }

  return true
}

export function getDeadlineReminderDedupeKey(roadmapId, milestoneId) {
  return `roadmap:${roadmapId}:milestone:${milestoneId}:deadline`
}

export function shouldCreateDeadlineReminder(deadline, completed) {
  if (completed || !deadline) {
    return false
  }

  const now = Date.now()
  const target = new Date(deadline).getTime()
  const diffDays = (target - now) / (1000 * 60 * 60 * 24)

  return diffDays >= 0 && diffDays <= DEADLINE_REMINDER_DAYS
}

export async function syncDeadlineReminderNotifications({ userId, roadmap }) {
  if (!userId || !roadmap?.milestones?.length) {
    return []
  }

  const createdNotifications = []

  for (const milestone of roadmap.milestones) {
    if (!shouldCreateDeadlineReminder(milestone.deadline, milestone.completed)) {
      continue
    }

    const dedupeKey = getDeadlineReminderDedupeKey(roadmap._id, milestone._id)
    const notification = await createNotification({
      userId,
      title: `Milestone due soon: ${milestone.title}`,
      message: `Your milestone "${milestone.title}" is due on ${new Date(milestone.deadline).toLocaleDateString()}.`,
      type: 'warning',
      link: '/roadmap',
      entityType: 'Roadmap',
      entityId: roadmap._id,
      metadata: {
        roadmapId: roadmap._id,
        milestoneId: milestone._id,
        milestoneTitle: milestone.title,
        deadline: milestone.deadline,
      },
      dedupeKey,
    })

    createdNotifications.push(notification)
  }

  return createdNotifications
}
