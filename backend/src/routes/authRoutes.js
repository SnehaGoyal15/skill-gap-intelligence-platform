import { Router } from 'express'
import {
  getMe,
  login,
  register,
  updateProfile,
  verifyLoginOtp,
  verifyRegisterOtp,
} from '../controllers/authController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = Router()

router.post('/register', register)
router.post('/verify-register-otp', verifyRegisterOtp)
router.post('/login', login)
router.post('/verify-login-otp', verifyLoginOtp)
router.get('/me', protect, getMe)
router.put('/profile', protect, updateProfile)

export default router
