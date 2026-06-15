import { api } from './api.js'

function unwrap(response) {
  return response?.data ?? { success: false, data: null }
}

function buildQuery(params = {}) {
  const searchParams = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return
    }

    searchParams.set(key, String(value))
  })

  const queryString = searchParams.toString()
  return queryString ? `?${queryString}` : ''
}

function normalizeRole(role) {
  if (!role) {
    return null
  }

  return {
    ...role,
    id: role.id ?? role._id,
    requiredSkills: (role.requiredSkills ?? []).map((skill) => ({
      skillName: skill.skillName ?? skill.name ?? '',
      minLevel: skill.minLevel ?? skill.minimumLevel ?? '',
      name: skill.skillName ?? skill.name ?? '',
      minimumLevel: skill.minLevel ?? skill.minimumLevel ?? '',
    })),
  }
}

function normalizePayload(payload = {}) {
  const requiredSkills = Array.isArray(payload.requiredSkills)
    ? payload.requiredSkills.map((skill) => ({
        skillName: skill.skillName ?? skill.name ?? '',
        minLevel: skill.minLevel ?? skill.minimumLevel ?? '',
      }))
    : undefined

  return {
    ...payload,
    ...(requiredSkills ? { requiredSkills } : {}),
  }
}

export async function getAllRoles(params = {}) {
  const response = unwrap(await api.get(`/roles${buildQuery(params)}`))

  return {
    ...response,
    data: Array.isArray(response?.data) ? response.data.map(normalizeRole) : [],
  }
}

export async function getRoleById(id) {
  const response = unwrap(await api.get(`/roles/${id}`))

  return {
    ...response,
    data: normalizeRole(response?.data),
  }
}

export async function createRole(payload) {
  return unwrap(await api.post('/roles', normalizePayload(payload)))
}

export async function updateRole(id, payload) {
  return unwrap(await api.put(`/roles/${id}`, normalizePayload(payload)))
}

export async function deleteRole(id) {
  return unwrap(await api.delete(`/roles/${id}`))
}

export async function getRolesByDepartment(department) {
  return getAllRoles({ department })
}
