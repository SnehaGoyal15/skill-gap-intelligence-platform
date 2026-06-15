import AppError from '../utils/AppError.js'

export function notFound(req, _res, next) {
  next(new AppError(`Route not found: ${req.originalUrl}`, 404))
}

export function errorHandler(error, _req, res, _next) {
  const statusCode = error.statusCode || 500
  const status = error.status || (statusCode >= 400 && statusCode < 500 ? 'fail' : 'error')

  if (statusCode >= 500) {
    console.error('Unhandled server error:', {
      message: error.message,
      stack: error.stack,
    })
  }

  if (error.name === 'MulterError') {
    return res.status(400).json({
      success: false,
      status: 'fail',
      message:
        error.code === 'LIMIT_FILE_SIZE'
          ? 'File too large. Maximum size is 5 MB.'
          : error.message || 'File upload error.',
    })
  }

  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      status: 'fail',
      message: error.message,
    })
  }

  if (error.name === 'CastError') {
    return res.status(400).json({
      success: false,
      status: 'fail',
      message: 'Invalid resource identifier.',
    })
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      status: 'fail',
      message: 'Duplicate field value entered.',
    })
  }

  return res.status(statusCode).json({
    success: false,
    status,
    message: error.message || 'Internal server error',
  })
}
