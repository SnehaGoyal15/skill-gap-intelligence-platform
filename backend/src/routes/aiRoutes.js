import { Router } from 'express'
import { extractResume } from '../controllers/aiController.js'

const router = Router()

// BINA AUTH KE - SIMPLE TEST
router.post('/extract-resume', extractResume)

export default router