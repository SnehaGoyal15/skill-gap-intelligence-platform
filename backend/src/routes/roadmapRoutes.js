import { Router } from 'express'
import { exportMyRoadmapPdf, generateRoadmap, getMyRoadmap, updateMilestone, updateTask } from '../controllers/roadmapController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = Router()

router.post('/generate', protect, generateRoadmap)
router.get('/me', protect, getMyRoadmap)
router.get('/export/pdf', protect, exportMyRoadmapPdf)
router.put('/milestone/:milestoneId', protect, updateMilestone)
router.put('/milestone/:milestoneId/task/:taskId', protect, updateTask)

export default router
