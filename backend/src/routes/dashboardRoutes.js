import { Router } from 'express'
import {
  getAdminDashboard,
  getMentorDashboard,
  getPlacementDashboard,
  getStudentDashboard,
} from '../controllers/dashboardController.js'
import { protect, restrictTo } from '../middleware/authMiddleware.js'

const router = Router()

router.get('/student', protect, getStudentDashboard)
router.get('/mentor', protect, restrictTo('Admin', 'Mentor'), getMentorDashboard)
router.get('/placement', protect, restrictTo('Admin', 'PlacementOfficer'), getPlacementDashboard)
router.get('/admin', protect, restrictTo('Admin'), getAdminDashboard)

export default router

