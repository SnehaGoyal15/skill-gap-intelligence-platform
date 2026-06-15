import asyncHandler from '../utils/asyncHandler.js'
import AppError from '../utils/AppError.js'
import { buildDashboardForRole } from '../services/dashboardMetricsService.js'

function normalizeRole(role) {
  return String(role ?? '').trim().toLowerCase()
}

function buildResponse(role, data) {
  return {
    success: true,
    data,
    meta: {
      role,
      generatedAt: new Date().toISOString(),
    },
  }
}

function ensureAllowedRole(userRole, allowedRoles) {
  if (!allowedRoles.includes(normalizeRole(userRole))) {
    throw new AppError('You do not have permission to access this dashboard.', 403)
  }
}

export const getStudentDashboard = asyncHandler(async (req, res) => {
  const data = await buildDashboardForRole('student', req.user._id)
  res.status(200).json(buildResponse('student', data))
})

export const getMentorDashboard = asyncHandler(async (req, res) => {
  ensureAllowedRole(req.user.role, ['mentor', 'admin'])
  const data = await buildDashboardForRole('mentor', req.user._id)
  res.status(200).json(buildResponse('mentor', data))
})

export const getPlacementDashboard = asyncHandler(async (req, res) => {
  ensureAllowedRole(req.user.role, ['placementofficer', 'placement_officer', 'admin'])
  const data = await buildDashboardForRole('placementofficer', req.user._id)
  res.status(200).json(buildResponse('placement', data))
})

export const getAdminDashboard = asyncHandler(async (req, res) => {
  ensureAllowedRole(req.user.role, ['admin'])
  const data = await buildDashboardForRole('admin', req.user._id)
  res.status(200).json(buildResponse('admin', data))
})

