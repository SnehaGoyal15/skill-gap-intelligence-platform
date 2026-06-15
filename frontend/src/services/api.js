import axios from 'axios'
import { API_URL } from '../constants/config.js'

export const TOKEN_STORAGE_KEY = 'sgip_auth_token'

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

function normalizeAuthToken(token) {
  if (typeof token !== 'string') {
    return null
  }

  const trimmed = token.trim()
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1)
  }

  return trimmed
}

api.interceptors.request.use(
  (config) => {
    let token = null

    if (typeof window !== 'undefined' && window.localStorage) {
      token = normalizeAuthToken(window.localStorage.getItem(TOKEN_STORAGE_KEY))
    }

    if (config?.data instanceof FormData) {
      config.headers = config.headers ?? {}
      delete config.headers['Content-Type']
      delete config.headers['content-type']
    }

    if (token) {
      config.headers = config.headers ?? {}
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  (error) => Promise.reject(error),
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && typeof window !== 'undefined') {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY)
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }

    return Promise.reject(formatApiError(error))
  },
)

export function formatApiError(error) {
  const responseData = error?.response?.data

  if (typeof responseData === 'string') {
    return new Error(responseData)
  }

  const message =
    responseData?.message ||
    responseData?.error ||
    error?.message ||
    'Something went wrong. Please try again.'

  const formattedError = new Error(message)
  formattedError.status = error?.response?.status
  formattedError.data = responseData
  formattedError.originalError = error

  return formattedError
}

export function getApiBaseUrl() {
  return API_URL
}
