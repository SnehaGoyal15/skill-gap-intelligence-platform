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

export async function getNotifications(params = {}) {
  return unwrap(await api.get(`/notifications${buildQuery(params)}`))
}

export async function getUnreadCount() {
  return unwrap(await api.get('/notifications/unread/count'))
}

export async function markAsRead(id) {
  return unwrap(await api.put(`/notifications/${id}/read`))
}

export async function markAllAsRead() {
  return unwrap(await api.put('/notifications/read-all'))
}

export async function deleteNotification(id) {
  return unwrap(await api.delete(`/notifications/${id}`))
}

export async function createNotification(data) {
  return unwrap(await api.post('/notifications', data))
}

