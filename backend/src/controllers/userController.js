import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { recordAuditEvent } from '../utils/auditLogger.js'
import { applyFilters, applySearch, buildPaginationMeta, normalizePaginationParams, paginate } from '../utils/pagination.js'

function serializeUser(user) {
  if (!user) {
    return null
  }

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}

export const getAllUsers = asyncHandler(async (req, res) => {
  const { page, limit, sortBy, sortOrder } = normalizePaginationParams(req.query ?? {})
  const { search = '', role = '' } = req.query ?? {}
  const query = User.find().select('-password')
  applyFilters(query, { role })
  applySearch(query, ['name', 'email'], search)
  const { docs: users, pagination } = await paginate(query, page, limit, sortBy, sortOrder)

  res.status(200).json({
    success: true,
    data: users.map(serializeUser),
    pagination: buildPaginationMeta(pagination.page, pagination.limit, pagination.total),
  })
})

export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password')

  if (!user) {
    throw new AppError('User not found.', 404)
  }

  res.status(200).json({
    success: true,
    data: serializeUser(user),
  })
})

export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)

  if (!user) {
    throw new AppError('User not found.', 404)
  }

  const before = user.toObject()
  const allowedFields = ['name', 'email', 'role', 'isEmailVerified', 'status']

  for (const field of allowedFields) {
    if (req.body?.[field] !== undefined) {
      user[field] = req.body[field]
    }
  }

  await user.save()
  if (before.role !== user.role) {
    await recordAuditEvent({
      req,
      action: 'USER_ROLE_CHANGED',
      entityType: 'User',
      entityId: user._id,
      changes: {
        before: { role: before.role },
        after: { role: user.role },
      },
    })
  }

  res.status(200).json({
    success: true,
    message: 'User updated successfully.',
    data: serializeUser(user),
  })
})

export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)

  if (!user) {
    throw new AppError('User not found.', 404)
  }

  await user.deleteOne()
  await recordAuditEvent({
    req,
    action: 'USER_DELETED',
    entityType: 'User',
    entityId: user._id,
    changes: {
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    },
  })

  res.status(200).json({
    success: true,
    message: 'User deleted successfully.',
  })
})
