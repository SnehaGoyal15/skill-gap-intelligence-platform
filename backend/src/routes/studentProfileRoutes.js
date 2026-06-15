import { Router } from 'express'
import {
  deleteStudentProfile,
  getMyStudentProfile,
  getStudentProfileById,
  updateStudentProfile,
  upsertMyStudentProfile,
} from '../controllers/studentProfileController.js'
import { checkOwnership, protect } from '../middleware/authMiddleware.js'
import StudentProfile from '../models/StudentProfile.js'

const router = Router()

router.get('/me', protect, getMyStudentProfile)
router.put('/me', protect, upsertMyStudentProfile)

router.get('/:id', protect, checkOwnership(StudentProfile, { allowRoles: ['Admin'] }), getStudentProfileById)
router.put('/:id', protect, checkOwnership(StudentProfile, { allowRoles: ['Admin'] }), updateStudentProfile)
router.delete('/:id', protect, checkOwnership(StudentProfile, { allowRoles: ['Admin'] }), deleteStudentProfile)

export default router
