import { api } from './api.js'

function unwrap(response) {
  return response?.data ?? { success: false, data: null }
}

export async function getStudentDashboard() {
  return unwrap(await api.get('/dashboard/student'))
}

export async function getMentorDashboard() {
  return unwrap(await api.get('/dashboard/mentor'))
}

export async function getPlacementDashboard() {
  return unwrap(await api.get('/dashboard/placement'))
}

export async function getAdminDashboard() {
  return unwrap(await api.get('/dashboard/admin'))
}

export async function exportReportsCsv() {
  return api.get('/reports/export/csv', { responseType: 'blob' })
}

export async function exportReportsPdf() {
  return api.get('/reports/export/pdf', { responseType: 'blob' })
}

