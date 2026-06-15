import { Router } from 'express'
import {
  deleteAnalysis,
  getAllAnalyses,
  getAnalysisById,
  getMyAnalyses,
  runAnalysis,
  saveAnalysis,
} from '../controllers/gapAnalysisController.js'
import { checkOwnership, protect, restrictTo } from '../middleware/authMiddleware.js'
import GapAnalysis from '../models/GapAnalysis.js'

const router = Router()

router.post('/run', protect, runAnalysis)
router.post('/save', protect, saveAnalysis)
router.get('/my', protect, getMyAnalyses)
router.get('/', protect, restrictTo('Admin'), getAllAnalyses)
router.get('/:id', protect, checkOwnership(GapAnalysis), getAnalysisById)
router.delete('/:id', protect, checkOwnership(GapAnalysis, { allowRoles: [], allowAdmin: false }), deleteAnalysis)

export default router
