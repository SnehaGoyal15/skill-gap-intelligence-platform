import multer from 'multer'
import { Router } from 'express'
import { deleteFile, uploadFile } from '../controllers/uploadController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = Router()
const upload = multer({
  limits: {
    fileSize: 50 * 1024 * 1024,
  },
})

router.post('/file', protect, upload.single('file'), uploadFile)
router.delete('/file', protect, deleteFile)

export default router
