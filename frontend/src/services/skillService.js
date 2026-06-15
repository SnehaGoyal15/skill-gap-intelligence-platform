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

export async function getMySkills(params = {}) {
  return unwrap(await api.get(`/skills/me${buildQuery(params)}`))
}

export async function getAllSkills(params = {}) {
  return unwrap(await api.get(`/skills${buildQuery(params)}`))
}

export async function getPendingSkills(params = {}) {
  return unwrap(await api.get(`/skills/pending${buildQuery(params)}`))
}

export async function addSkill(data) {
  return unwrap(await api.post('/skills', data))
}

export async function updateSkill(id, data) {
  return unwrap(await api.put(`/skills/${id}`, data))
}

export async function deleteSkill(id) {
  return unwrap(await api.delete(`/skills/${id}`))
}

export async function verifySkill(id, data) {
  return unwrap(await api.patch(`/skills/${id}/verify`, data))
}

export async function downloadSkillEvidence(id) {
  const response = await api.get(`/skills/${id}/download`, {
    responseType: 'blob',
  })

  return response.data
}
