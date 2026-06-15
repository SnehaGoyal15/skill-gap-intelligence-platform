import asyncHandler from '../utils/asyncHandler.js'
import AppError from '../utils/AppError.js'
import { extractSkillsFromResume } from '../services/aiService.js'

const MAX_FILE_SIZE = 50 * 1024 * 1024

function getUploadFromRequest(req) {
  if (req.file) {
    return req.file
  }

  if (Array.isArray(req.files) && req.files.length > 0) {
    return req.files[0]
  }

  return null
}

export const extractResume = asyncHandler(async (req, res) => {
  const { fileContentBase64, fileName, mimeType } = req.body ?? {}
  const uploadedFile = getUploadFromRequest(req)

  let base64Input = String(fileContentBase64 ?? '').trim()
  let resolvedFileName = String(fileName ?? uploadedFile?.originalname ?? '').trim()
  let resolvedMimeType = String(mimeType ?? uploadedFile?.mimetype ?? '').trim()

  if (!base64Input && uploadedFile?.buffer) {
    if (uploadedFile.buffer.length > MAX_FILE_SIZE) {
      throw new AppError('Resume file must be 50MB or smaller.', 413)
    }

    base64Input = uploadedFile.buffer.toString('base64')
    resolvedFileName = resolvedFileName || uploadedFile.originalname || 'resume.pdf'
    resolvedMimeType = resolvedMimeType || uploadedFile.mimetype || 'application/pdf'
  }

  if (!base64Input) {
    throw new AppError('fileContentBase64 is required.', 400)
  }

  const extracted = await extractSkillsFromResume(base64Input, resolvedFileName, resolvedMimeType)

  return res.status(200).json({
    success: true,
    message: 'Resume skills extracted successfully.',
    data: extracted,
  })
})
