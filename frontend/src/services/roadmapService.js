import { api } from './api.js'

function unwrap(response) {
  return response?.data ?? { success: false, data: null }
}

export async function generateRoadmap(gapAnalysisId) {
  return unwrap(await api.post('/roadmap/generate', { gapAnalysisId }))
}

export async function getMyRoadmap() {
  return unwrap(await api.get('/roadmap/me'))
}

export async function updateMilestone(milestoneId, completed) {
  return unwrap(await api.put(`/roadmap/milestone/${milestoneId}`, { completed }))
}

export async function updateTask(milestoneId, taskId, completed) {
  return unwrap(await api.put(`/roadmap/milestone/${milestoneId}/task/${taskId}`, { completed }))
}

export async function exportRoadmapPdf() {
  const response = await api.get('/roadmap/export/pdf', {
    responseType: 'blob',
  })

  return response.data
}
