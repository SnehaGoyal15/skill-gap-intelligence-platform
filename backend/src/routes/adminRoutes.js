import { Router } from 'express'
import {
  deleteUser,
  getAuditLogs,
  getAllUsers,
  getSystemSettings,
  getUserById,
  suspendUser,
  updateSystemSettings,
  updateUserRole,
} from '../controllers/adminController.js'
import { protect, restrictTo } from '../middleware/authMiddleware.js'
import { logDestructiveAction } from '../middleware/destructiveActionMiddleware.js'

const router = Router()

router.use(protect, restrictTo('Admin'))

router.get('/users', getAllUsers)
router.get('/users/:id', getUserById)
router.put('/users/:id/role', logDestructiveAction({ action: 'USER_ROLE_CHANGED', entityType: 'User' }), updateUserRole)
router.put('/users/:id/suspend', logDestructiveAction({ action: 'USER_SUSPENDED', entityType: 'User' }), suspendUser)
router.delete('/users/:id', logDestructiveAction({ action: 'USER_DELETED', entityType: 'User' }), deleteUser)
router.get('/audit-logs', getAuditLogs)
router.get('/settings', getSystemSettings)
router.put('/settings', updateSystemSettings)

export default router

