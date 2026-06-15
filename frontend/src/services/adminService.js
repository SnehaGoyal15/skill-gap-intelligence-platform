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

export async function getAllUsers(params = {}) {
  return unwrap(await api.get(`/admin/users${buildQuery(params)}`))
}

export async function getUserById(id) {
  return unwrap(await api.get(`/admin/users/${id}`))
}

export async function updateUserRole(id, role) {
  return unwrap(await api.put(`/admin/users/${id}/role`, { role }))
}

export async function suspendUser(id) {
  return unwrap(await api.put(`/admin/users/${id}/suspend`))
}

export async function deleteUser(id) {
  return unwrap(await api.delete(`/admin/users/${id}`))
}

export async function getAuditLogs(params = {}) {
  return unwrap(await api.get(`/admin/audit-logs${buildQuery(params)}`))
}

export async function getSystemSettings() {
  return unwrap(await api.get('/admin/settings'))
}

export async function updateSystemSettings(settings) {
  return unwrap(await api.put('/admin/settings', settings))
}

export async function getAdminDashboardMetrics() {
  return unwrap(await api.get('/dashboard/admin'))
}

