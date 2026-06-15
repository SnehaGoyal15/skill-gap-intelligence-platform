import { api } from './api.js'

function unwrap(response) {
  return response?.data ?? { success: false, data: null }
}

export async function runAnalysis(roleId) {
  return unwrap(await api.post('/gap-analysis/run', { roleId }))
}

export async function saveAnalysis(roleId) {
  return unwrap(await api.post('/gap-analysis/save', { roleId }))
}

export async function createAnalysis(roleId) {
  return saveAnalysis(roleId)
}

export async function getMyAnalyses(params = {}) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return
    }
    query.set(key, String(value))
  })

  return unwrap(await api.get(`/gap-analysis/my${query.toString() ? `?${query.toString()}` : ''}`))
}

export async function getAnalysisById(id) {
  return unwrap(await api.get(`/gap-analysis/${id}`))
}

export async function deleteAnalysis(id) {
  return unwrap(await api.delete(`/gap-analysis/${id}`))
}

export async function getAllAnalyses(params = {}) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return
    }
    query.set(key, String(value))
  })

  return unwrap(await api.get(`/gap-analysis${query.toString() ? `?${query.toString()}` : ''}`))
}
