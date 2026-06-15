import { Router } from 'express'
import {
  createProfile,
  getProfile,
  getProfileHistory,
  reviewProfile,
  submitProfile,
  updateProfile,
} from '../controllers/profileController.js'
import { protect, restrictTo } from '../middleware/authMiddleware.js'

const router = Router()

router.post('/create', protect, createProfile)
router.put('/update', protect, updateProfile)
router.post('/submit', protect, submitProfile)
router.put('/review/:userId', protect, restrictTo('Admin', 'Mentor'), reviewProfile)
router.get('/me', protect, getProfile)
router.get('/history', protect, getProfileHistory)

export default router
