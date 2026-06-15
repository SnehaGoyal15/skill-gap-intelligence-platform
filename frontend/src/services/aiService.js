import { api } from './api.js'

const MAX_FILE_SIZE = 50 * 1024 * 1024

function unwrap(response) {
  return response?.data ?? { success: false, data: null }
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error('Unable to read the selected file.'))
    reader.readAsDataURL(file)
  })
}

export async function extractResumeSkills(fileOrPayload) {
  if (!fileOrPayload) {
    throw new Error('A PDF file is required.')
  }

  let payload = fileOrPayload

  if (typeof File !== 'undefined' && fileOrPayload instanceof File) {
    if (fileOrPayload.size > MAX_FILE_SIZE) {
      throw new Error('Resume file must be 50MB or smaller.')
    }

    // 1. Generate the Data URL string from the file
    const dataUrl = await fileToDataUrl(fileOrPayload)
    
    // 2. Extract ONLY the base64 characters by splitting at the comma
    //    Example: "data:application/pdf;base64,JVBER..." becomes "JVBER..."
    const cleanBase64 = dataUrl.split(',')[1] || ''

    payload = {
      fileContentBase64: cleanBase64,
      fileName: fileOrPayload.name,
      mimeType: fileOrPayload.type || 'application/pdf',
    }
  }

  return unwrap(await api.post('/ai/extract-resume', payload))
}

export async function parseJobDescription(jdText) {
  return unwrap(await api.post('/ai/parse-job-description', { jdText }))
}

export async function normalizeSkill(skillName) {
  return unwrap(await api.post('/ai/normalize-skill', { skillName }))
}

export async function recommendRoadmap(payload) {
  return unwrap(await api.post('/ai/recommend-roadmap', payload))
}