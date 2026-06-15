import CareerRole from '../models/CareerRole.js'
import GapAnalysis from '../models/GapAnalysis.js'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { recordAuditEvent } from '../utils/auditLogger.js'
import { applyFilters, applySearch, buildPaginationMeta, normalizePaginationParams, paginate } from '../utils/pagination.js'

const VALID_LEVELS = ['Beginner', 'Intermediate', 'Advanced']
const DEFAULT_ROLES = [
  {
    title: 'Frontend React Developer',
    department: 'Computer Science & Engineering',
    requiredSkills: [
      { skillName: 'React', minLevel: 'Intermediate' },
      { skillName: 'TypeScript', minLevel: 'Intermediate' },
      { skillName: 'CSS & Tailwind', minLevel: 'Intermediate' },
    ],
    description: 'Build interactive, highly descriptive, and fully optimized user interfaces in React and TS.',
    experienceYears: 0,
  },
  {
    title: 'Fullstack Node Developer',
    department: 'Computer Science & Engineering',
    requiredSkills: [
      { skillName: 'React', minLevel: 'Intermediate' },
      { skillName: 'NodeJS & Express', minLevel: 'Intermediate' },
      { skillName: 'MongoDB', minLevel: 'Intermediate' },
      { skillName: 'TypeScript', minLevel: 'Beginner' },
    ],
    description: 'Build robust backends and integrate with responsive client interfaces.',
    experienceYears: 0,
  },
  {
    title: 'Data Analyst',
    department: 'Information Technology',
    requiredSkills: [
      { skillName: 'Python', minLevel: 'Intermediate' },
      { skillName: 'SQL Database', minLevel: 'Intermediate' },
      { skillName: 'Data Visualization', minLevel: 'Intermediate' },
    ],
    description: 'Gather, analyze, process, and present rich, interactive datasets using modern visual tools.',
    experienceYears: 0,
  },
]

function normalizeRoleSkill(skill) {
  if (!skill) {
    return null
  }

  const skillName = String(skill.skillName ?? skill.name ?? '').trim()
  const minLevel = String(skill.minLevel ?? skill.minimumLevel ?? '').trim()

  if (!skillName || !VALID_LEVELS.includes(minLevel)) {
    return null
  }

  return {
    skillName,
    minLevel,
  }
}

function serializeRole(role) {
  if (!role) {
    return null
  }

  return {
    id: role._id,
    title: role.title,
    department: role.department,
    requiredSkills: (role.requiredSkills ?? []).map((skill) => ({
      skillName: skill.skillName,
      minLevel: skill.minLevel,
    })),
    description: role.description,
    experienceYears: role.experienceYears,
    createdAt: role.createdAt,
    updatedAt: role.updatedAt,
  }
}

export async function seedDefaultRolesIfNeeded() {
  const existingCount = await CareerRole.countDocuments({})

  if (existingCount > 0) {
    return
  }

  await CareerRole.insertMany(
    DEFAULT_ROLES.map((role) => ({
      title: role.title,
      department: role.department,
      requiredSkills: role.requiredSkills,
      description: role.description,
      experienceYears: role.experienceYears,
    })),
  )
}

export const createRole = asyncHandler(async (req, res) => {
  const { title, department, requiredSkills = [], description = '', experienceYears = 0 } = req.body ?? {}

  if (!title || !department || !Array.isArray(requiredSkills) || requiredSkills.length === 0) {
    throw new AppError('title, department, and requiredSkills are required.', 400)
  }

  const normalizedRequiredSkills = requiredSkills.map(normalizeRoleSkill).filter(Boolean)

  if (normalizedRequiredSkills.length !== requiredSkills.length) {
    throw new AppError('requiredSkills must contain skillName and minLevel values.', 400)
  }

  const role = await CareerRole.create({
    title,
    department,
    requiredSkills: normalizedRequiredSkills,
    description,
    experienceYears,
  })

  await recordAuditEvent({
    req,
    action: 'CAREER_ROLE_CREATED',
    entityType: 'CareerRole',
    entityId: role._id,
    changes: {
      title: role.title,
      department: role.department,
      requiredSkills: role.requiredSkills,
      description: role.description,
      experienceYears: role.experienceYears,
    },
  })

  res.status(201).json({
    success: true,
    message: 'Role created successfully.',
    data: serializeRole(role),
  })
})

export const getAllRoles = asyncHandler(async (req, res) => {
  await seedDefaultRolesIfNeeded()

  const { search = '', department = '' } = req.query ?? {}
  const { page, limit, sortBy, sortOrder } = normalizePaginationParams(req.query ?? {})
  const query = CareerRole.find()

  applyFilters(query, { department })
  applySearch(query, ['title', 'description', 'department'], search)

  const { docs: roles, pagination } = await paginate(query, page, limit, sortBy, sortOrder)

  res.status(200).json({
    success: true,
    data: roles.map(serializeRole),
    pagination: buildPaginationMeta(pagination.page, pagination.limit, pagination.total),
  })
})

export const getRoleById = asyncHandler(async (req, res) => {
  const role = await CareerRole.findById(req.params.id)

  if (!role) {
    throw new AppError('Role not found.', 404)
  }

  res.status(200).json({
    success: true,
    data: serializeRole(role),
  })
})

export const updateRole = asyncHandler(async (req, res) => {
  const role = await CareerRole.findById(req.params.id)

  if (!role) {
    throw new AppError('Role not found.', 404)
  }

  const before = role.toObject()
  const allowedFields = ['title', 'department', 'requiredSkills', 'description', 'experienceYears']

  for (const field of allowedFields) {
    if (req.body?.[field] !== undefined) {
      if (field === 'requiredSkills') {
        if (!Array.isArray(req.body[field]) || req.body[field].length === 0) {
          throw new AppError('requiredSkills must be a non-empty array.', 400)
        }

        const normalizedRequiredSkills = req.body[field].map(normalizeRoleSkill).filter(Boolean)

        if (normalizedRequiredSkills.length !== req.body[field].length) {
          throw new AppError('requiredSkills must contain skillName and minLevel values.', 400)
        }

        role[field] = normalizedRequiredSkills
      } else {
        role[field] = req.body[field]
      }
    }
  }

  await role.save()
  await recordAuditEvent({
    req,
    action: 'CAREER_ROLE_UPDATED',
    entityType: 'CareerRole',
    entityId: role._id,
    changes: {
      before: {
        title: before.title,
        department: before.department,
        requiredSkills: before.requiredSkills,
        description: before.description,
        experienceYears: before.experienceYears,
      },
      after: {
        title: role.title,
        department: role.department,
        requiredSkills: role.requiredSkills,
        description: role.description,
        experienceYears: role.experienceYears,
      },
    },
  })

  res.status(200).json({
    success: true,
    message: 'Role updated successfully.',
    data: serializeRole(role),
  })
})

export const deleteRole = asyncHandler(async (req, res) => {
  const role = await CareerRole.findById(req.params.id)

  if (!role) {
    throw new AppError('Role not found.', 404)
  }

  const usedInAnalysis = await GapAnalysis.exists({ roleId: role._id })

  if (usedInAnalysis) {
    throw new AppError('This role is already used in gap analyses and cannot be deleted.', 409)
  }

  await role.deleteOne()
  await recordAuditEvent({
    req,
    action: 'CAREER_ROLE_DELETED',
    entityType: 'CareerRole',
    entityId: role._id,
    changes: {
      title: role.title,
      department: role.department,
    },
  })

  res.status(200).json({
    success: true,
    message: 'Role deleted successfully.',
  })
})
