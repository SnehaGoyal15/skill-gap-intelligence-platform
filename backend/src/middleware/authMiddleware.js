import jwt from 'jsonwebtoken'
import AppError from '../utils/AppError.js'
import User from '../models/User.js'

function extractToken(authorizationHeader) {
  if (!authorizationHeader) {
    return null
  }

  const [scheme, token] = String(authorizationHeader).split(' ')
  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    return null
  }

  return token
}

export async function protect(req, _res, next) {
  try {
    const token = extractToken(req.headers.authorization)

    if (!token) {
      return next(new AppError('Not authorized. No token provided.', 401))
    }

    const secret = process.env.JWT_SECRET
    if (!secret) {
      return next(new AppError('JWT_SECRET is not configured.', 500))
    }

    const decoded = jwt.verify(token, secret)
    const userId = decoded?.id

    if (!userId) {
      return next(new AppError('Invalid token.', 401))
    }

    const user = await User.findById(userId).select('-password')

    if (!user) {
      return next(new AppError('User not found.', 401))
    }

    if (user.status && user.status !== 'Active') {
      return next(new AppError('Account is suspended or inactive.', 403))
    }

    req.user = user
    req.tokenPayload = decoded
    next()
  } catch (error) {
    next(new AppError('Not authorized, token failed.', 401))
  }
}

export function restrictTo(...allowedRoles) {
  return (req, _res, next) => {
    const role = req.user?.role

    if (!role || !allowedRoles.includes(role)) {
      return next(new AppError('You do not have permission to perform this action.', 403))
    }

    next()
  }
}

function getResourceId(req, model, paramKey) {
  if (paramKey && req.params?.[paramKey]) {
    return req.params[paramKey]
  }

  if (req.params?.id) {
    return req.params.id
  }

  const modelName = String(model?.modelName ?? '')
  const lowerName = modelName.charAt(0).toLowerCase() + modelName.slice(1)

  return req.params?.[`${lowerName}Id`] ?? req.params?.[`${modelName}Id`] ?? null
}

function hasTenantMismatch(user, resource) {
  const userOrganizationId = user?.organizationId ? String(user.organizationId) : ''
  const resourceOrganizationId = resource?.organizationId ? String(resource.organizationId) : ''

  if (!userOrganizationId || !resourceOrganizationId) {
    return false
  }

  return userOrganizationId !== resourceOrganizationId
}

export function checkTenantAccess(req, _res, next) {
  const resource = req.resource ?? req.ownershipResource ?? null

  if (!resource) {
    return next()
  }

  if (req.user?.role === 'Admin') {
    return next()
  }

  if (hasTenantMismatch(req.user, resource)) {
    return next(new AppError('You do not have permission to access this tenant resource.', 403))
  }

  next()
}

export function checkOwnership(model, options = {}) {
  return async (req, _res, next) => {
    try {
      const resourceId = getResourceId(req, model, options.paramKey)

      if (!resourceId) {
        return next(new AppError('Resource identifier is required.', 400))
      }

      const resource = await model.findById(resourceId)

      if (!resource) {
        return next(new AppError(`${model.modelName} not found.`, 404))
      }

      req.resource = resource
      req.ownershipResource = resource

      if (hasTenantMismatch(req.user, resource) && req.user?.role !== 'Admin') {
        return next(new AppError('You do not have permission to access this tenant resource.', 403))
      }

      const ownerField = options.ownerField ?? 'userId'
      const ownerId = resource?.[ownerField]
      const isOwner = ownerId && String(ownerId) === String(req.user?._id)

      const allowedRoles = options.allowRoles ?? (options.allowAdmin === false ? [] : ['Admin'])
      const isAllowedRole = allowedRoles.includes(req.user?.role)
      const canBypassAsRole = isAllowedRole

      if (isOwner || canBypassAsRole) {
        return next()
      }

      return next(new AppError('You do not have permission to perform this action.', 403))
    } catch (error) {
      next(new AppError('Not authorized, resource check failed.', 401))
    }
  }
}
