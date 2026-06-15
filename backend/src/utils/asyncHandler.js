export default function asyncHandler(fn) {
  return function wrappedAsyncHandler(req, res, next) {
    console.log('asyncHandler invoked for', fn.name || '<anonymous>', 'nextType=', typeof next)

    const promise = Promise.resolve(fn(req, res, next))

    if (typeof next !== 'function') {
      promise.catch((error) => {
        console.error('asyncHandler received invalid next callback:', typeof next, error)
        res.status(500).json({
          success: false,
          status: 'error',
          message: error?.message || 'An unexpected error occurred.',
        })
      })
      return
    }

    promise.catch((error) => {
      console.error('asyncHandler caught error for', fn.name || '<anonymous>', error)
      next(error)
    })
  }
}
