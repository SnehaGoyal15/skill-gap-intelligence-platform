import { Router } from 'express'
import { deleteUser, getAllUsers, getUserById, updateUser } from '../controllers/userController.js'
import { protect, restrictTo } from '../middleware/authMiddleware.js'

const router = Router()

router.use(protect, restrictTo('Admin'))

router.get('/', getAllUsers)
router.get('/:id', getUserById)
router.put('/:id', updateUser)
router.delete('/:id', deleteUser)

export default router
