import { Router } from 'express'
import {
  addSkill,
  deleteSkill,
  downloadSkillEvidence,
  getAllSkills,
  getPendingSkills,
  getMySkills,
  updateSkill,
  verifySkill,
} from '../controllers/skillController.js'
import { protect, restrictTo } from '../middleware/authMiddleware.js'

const router = Router()

router.post('/', protect, addSkill)
router.get('/me', protect, getMySkills)
router.get('/pending', protect, restrictTo('Admin', 'Mentor'), getPendingSkills)
router.get('/', protect, restrictTo('Admin', 'Mentor'), getAllSkills)
router.get('/:id/download', protect, downloadSkillEvidence)
router.put('/:id', protect, updateSkill)
router.delete('/:id', protect, deleteSkill)
router.patch('/:id/verify', protect, restrictTo('Admin', 'Mentor'), verifySkill)

export default router
