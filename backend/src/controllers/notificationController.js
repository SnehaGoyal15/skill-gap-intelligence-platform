import asyncHandler from '../utils/asyncHandler.js'
import AppError from '../utils/AppError.js'
import {
  createNotification,
  deleteUserNotification,
  getNotificationsForUser,
  getUnreadCountForUser,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService.js'

function serializeResponse(notification) {
  return notification
}

export const createNotificationController = asyncHandler(async (req, res) => {
  const notification = await createNotification({
    userId: req.body?.userId,
    title: req.body?.title,
    message: req.body?.message,
    type: req.body?.type,
    link: req.body?.link,
    entityType: req.body?.entityType,
    entityId: req.body?.entityId,
    metadata: req.body?.metadata,
    dedupeKey: req.body?.dedupeKey,
  })

  res.status(201).json({
    success: true,
    message: 'Notification created successfully.',
    data: serializeResponse(notification),
  })
})

export const getMyNotifications = asyncHandler(async (req, res) => {
  const { page, limit, read } = req.query ?? {}
  const result = await getNotificationsForUser({
    userId: req.user._id,
    page,
    limit,
    read,
  })

  res.status(200).json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  })
})

export const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await getUnreadCountForUser(req.user._id)

  res.status(200).json({
    success: true,
    data: count,
  })
})

export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await markNotificationRead(req.user._id, req.params.id)

  res.status(200).json({
    success: true,
    message: 'Notification marked as read.',
    data: notification,
  })
})

export const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await markAllNotificationsRead(req.user._id)

  res.status(200).json({
    success: true,
    message: 'All notifications marked as read.',
    data: result.items,
    pagination: result.pagination,
  })
})

export const deleteNotification = asyncHandler(async (req, res) => {
  await deleteUserNotification(req.user._id, req.params.id)

  res.status(200).json({
    success: true,
    message: 'Notification deleted successfully.',
  })
})

