function stripHtmlTags(value) {
  return String(value ?? '').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<\/?[^>]+>/g, '')
}

export function sanitizeText(value) {
  return stripHtmlTags(value).replace(/\s+/g, ' ').trim()
}

export function sanitizePayload(payload = {}, fields = []) {
  const output = { ...payload }

  for (const field of fields) {
    if (typeof output[field] === 'string') {
      output[field] = sanitizeText(output[field])
    }
  }

  return output
}

