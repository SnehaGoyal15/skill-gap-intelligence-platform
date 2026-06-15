import { Router } from 'express'
import { exportReportsCsv, exportReportsPdf } from '../controllers/reportsController.js'
import { protect, restrictTo } from '../middleware/authMiddleware.js'

const router = Router()

router.get('/export/csv', protect, restrictTo('Admin', 'PlacementOfficer'), exportReportsCsv)
router.get('/export/pdf', protect, restrictTo('Admin', 'PlacementOfficer'), exportReportsPdf)

export default router

