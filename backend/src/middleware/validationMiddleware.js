import AppError from '../utils/AppError.js'

const emailPattern = /^\S+@\S+\.\S+$/
const passwordPattern = /^.{6,}$/

export function validate(rules = {}) {
  return (req, _res, next) => {
    const source = req.body ?? {}
    const errors = []

    for (const [field, rule] of Object.entries(rules)) {
      const value = source[field]

      if (rule.required && (value === undefined || value === null || String(value).trim() === '')) {
        errors.push(`${field} is required`)
        continue
      }

      if (rule.email && value && !emailPattern.test(String(value))) {
        errors.push(`${field} must be a valid email`)
      }

      if (rule.password && value && !passwordPattern.test(String(value))) {
        errors.push(`${field} must be at least 6 characters`)
      }
    }

    if (errors.length > 0) {
      return next(new AppError(errors.join(', '), 400))
    }

    next()
  }
}

export const commonValidators = {
  email: { required: true, email: true },
  password: { required: true, password: true },
  required: { required: true },
}
