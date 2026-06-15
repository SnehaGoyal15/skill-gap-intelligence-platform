import { api } from './api.js'

function unwrap(response) {
  return response?.data ?? { success: false, data: null }
}

export async function uploadFile(file) {
  if (!file) {
    throw new Error('A file is required for upload.')
  }

  const formData = new FormData()
  formData.append('file', file)

  return unwrap(await api.post('/upload/file', formData))
}

export async function deleteFile({ publicId, fileUrl } = {}) {
  return unwrap(await api.delete('/upload/file', { data: { publicId, fileUrl } }))
}
