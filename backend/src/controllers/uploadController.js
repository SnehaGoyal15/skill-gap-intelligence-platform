import multer from 'multer'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'
import cloudinaryClient from '../config/cloudinary.js'
import { recordAuditEvent } from '../utils/auditLogger.js'

const storage = multer.memoryStorage()
const MAX_UPLOAD_SIZE = 50 * 1024 * 1024
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
])

export const uploadSingle = multer({
  storage,
  limits: {
    fileSize: MAX_UPLOAD_SIZE,
  },
  fileFilter: (_req, file, cb) => {
    const isAllowedMimeType = ALLOWED_MIME_TYPES.has(file.mimetype)
    const isPdf = String(file.originalname ?? '').toLowerCase().endsWith('.pdf')

    if (!isAllowedMimeType && !isPdf) {
      cb(new AppError('Unsupported file type. Please upload a PDF or document file.', 400))
      return
    }

    cb(null, true)
  },
})

function uploadBuffer(buffer, options = {}) {
  return new Promise((resolve, reject) => {
    const stream = cloudinaryClient.uploader.upload_stream(
      {
        folder: 'sgip/evidence',
        resource_type: 'auto',
        access_mode: 'public',
        type: 'upload',
        ...options,
      },
      (error, result) => {
        if (error) {
          reject(error)
          return
        }

        resolve(result)
      },
    )

    stream.end(buffer)
  })
}

function extractPublicIdFromUrl(fileUrl) {
  if (!fileUrl) {
    return null
  }

  try {
    const pathname = new URL(fileUrl).pathname
    const withoutExtension = pathname.replace(/\.[^/.]+$/, '')
    const segments = withoutExtension.split('/').filter(Boolean)
    const uploadIndex = segments.lastIndexOf('upload')

    if (uploadIndex === -1 || uploadIndex === segments.length - 1) {
      return null
    }

    return segments.slice(uploadIndex + 1).join('/')
  } catch (_error) {
    return null
  }
}

export const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('No file uploaded.', 400)
  }

  const result = await uploadBuffer(req.file.buffer, {
    original_filename: req.file.originalname,
  })

  res.status(201).json({
    success: true,
    message: 'File uploaded successfully.',
    data: {
      publicId: result.public_id,
      url: result.secure_url ?? result.url,
      resourceType: result.resource_type,
      format: result.format,
      bytes: result.bytes,
    },
  })
})

export const deleteFile = asyncHandler(async (req, res) => {
  const { publicId, fileUrl } = req.body ?? {}
  const resolvedPublicId = publicId ?? extractPublicIdFromUrl(fileUrl)

  if (!resolvedPublicId) {
    throw new AppError('publicId or fileUrl is required.', 400)
  }

  const result = await cloudinaryClient.uploader.destroy(resolvedPublicId, {
    resource_type: 'auto',
  })

  await recordAuditEvent({
    req,
    action: 'FILE_DELETED',
    entityType: 'File',
    entityId: resolvedPublicId,
    changes: {
      publicId: resolvedPublicId,
      fileUrl: fileUrl ?? '',
      cloudinaryResult: result,
    },
  })

  res.status(200).json({
    success: true,
    message: 'File deleted successfully.',
    data: {
      result,
    },
  })
})
