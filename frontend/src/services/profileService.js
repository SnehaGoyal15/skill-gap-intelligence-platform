import { api } from './api.js'

export async function getProfile() {
  const response = await api.get('/profile/me')
  return response.data
}

export async function getProfileHistory() {
  const response = await api.get('/profile/history')
  return response.data
}

export async function createProfile(payload) {
  const response = await api.post('/profile/create', payload)
  return response.data
}

export async function updateProfile(payload) {
  const response = await api.put('/profile/update', payload)
  return response.data
}

export async function submitProfile(payload = {}) {
  const response = await api.post('/profile/submit', payload)
  return response.data
}

export async function reviewProfile(userId, payload) {
  const response = await api.put(`/profile/review/${userId}`, payload)
  return response.data
}
