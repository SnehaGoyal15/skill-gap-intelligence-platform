const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {}

export const API_URL = env.VITE_API_URL ?? 'http://localhost:5000/api/v1'
export const APP_NAME = env.VITE_APP_NAME ?? 'SGIP Platform'
