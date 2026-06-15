import { Router } from 'express'
import {
  createNotificationController,
  deleteNotification,
  getMyNotifications,
  getUnreadCount,
  markAllAsRead,
  markAsRead,
} from '../controllers/notificationController.js'
import { protect, restrictTo } from '../middleware/authMiddleware.js'

const router = Router()

router.get('/', protect, getMyNotifications)
router.get('/unread/count', protect, getUnreadCount)
router.put('/:id/read', protect, markAsRead)
router.put('/read-all', protect, markAllAsRead)
router.delete('/:id', protect, deleteNotification)
router.post('/', protect, restrictTo('Admin'), createNotificationController)

export default router

