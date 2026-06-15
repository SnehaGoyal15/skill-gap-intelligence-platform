import { Router } from 'express'
import {
  createRole,
  deleteRole,
  getAllRoles,
  getRoleById,
  updateRole,
} from '../controllers/roleController.js'
import { protect, restrictTo } from '../middleware/authMiddleware.js'

const router = Router()

router.get('/', protect, getAllRoles)
router.get('/:id', protect, getRoleById)
router.post('/', protect, restrictTo('Admin'), createRole)
router.put('/:id', protect, restrictTo('Admin'), updateRole)
router.delete('/:id', protect, restrictTo('Admin'), deleteRole)

export default router
