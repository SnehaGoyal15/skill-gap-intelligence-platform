import { api, TOKEN_STORAGE_KEY } from './api.js'
import { clone, delay, readStoredValue, removeStoredValue, writeStoredValue } from './mockStore.js'

const CURRENT_USER_STORAGE_KEY = 'sgip_current_user'
const CURRENT_ROLE_STORAGE_KEY = 'sgip_current_role'
const PENDING_REGISTER_EMAIL_KEY = 'sgip_pending_register_email'
const PENDING_LOGIN_EMAIL_KEY = 'sgip_pending_login_email'

function sanitizeUser(user) {
  if (!user) {
    return null
  }

  const safeUser = { ...user }
  delete safeUser.password
  return safeUser
}

function storeCurrentSession(user, token) {
  if (!user || !token) {
    return
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
  }
  writeStoredValue(CURRENT_USER_STORAGE_KEY, sanitizeUser(user))
  writeStoredValue(CURRENT_ROLE_STORAGE_KEY, sanitizeUser(user)?.role ?? 'Student')
}

export function storeAuthSession(user, token) {
  storeCurrentSession(user, token)
}

export function storePendingLoginEmail(email) {
  if (typeof window === 'undefined') {
    return
  }

  const normalizedEmail = String(email ?? '').trim().toLowerCase()

  if (normalizedEmail) {
    window.sessionStorage.setItem(PENDING_LOGIN_EMAIL_KEY, normalizedEmail)
  }
}

export function getPendingLoginEmail() {
  if (typeof window === 'undefined') {
    return ''
  }

  return window.sessionStorage.getItem(PENDING_LOGIN_EMAIL_KEY) ?? ''
}

export function clearPendingLoginEmail() {
  if (typeof window === 'undefined') {
    return
  }

  window.sessionStorage.removeItem(PENDING_LOGIN_EMAIL_KEY)
}

export function storePendingRegisterEmail(email) {
  if (typeof window === 'undefined') {
    return
  }

  const normalizedEmail = String(email ?? '').trim().toLowerCase()

  if (normalizedEmail) {
    window.sessionStorage.setItem(PENDING_REGISTER_EMAIL_KEY, normalizedEmail)
  }
}

export function getPendingRegisterEmail() {
  if (typeof window === 'undefined') {
    return ''
  }

  return window.sessionStorage.getItem(PENDING_REGISTER_EMAIL_KEY) ?? ''
}

export function clearPendingRegisterEmail() {
  if (typeof window === 'undefined') {
    return
  }

  window.sessionStorage.removeItem(PENDING_REGISTER_EMAIL_KEY)
}

export async function login(email, password) {
  const normalizedEmail = String(email ?? '').trim().toLowerCase()

  if (!normalizedEmail || !password) {
    throw new Error('Email and password are required.')
  }

  try {
    const response = await api.post('/auth/login', {
      email: normalizedEmail,
      password,
    })

    console.log('AuthService login API response:', response)
    storePendingLoginEmail(normalizedEmail)
    return response.data
  } catch (error) {
    console.log('AuthService login API error:', error)
    throw error
  }
}

export async function verifyLoginOtp(email, otp) {
  const normalizedEmail = String(email ?? '').trim().toLowerCase()

  if (!normalizedEmail || !otp) {
    throw new Error('Email and OTP are required.')
  }

  try {
    const response = await api.post('/auth/verify-login-otp', {
      email: normalizedEmail,
      otp,
    })

    const user = response?.data?.user ?? null
    const token = response?.data?.token ?? null

    if (user && token) {
      storeAuthSession(user, token)
    }

    clearPendingLoginEmail()
    return response.data
  } catch (error) {
    console.log('AuthService verify-login-otp API error:', error)
    throw error
  }
}

export async function register(userData) {
  const normalizedEmail = String(userData?.email ?? '').trim().toLowerCase()

  if (!normalizedEmail || !userData?.password) {
    throw new Error('Please provide valid registration details.')
  }

  const response = await api.post('/auth/register', {
    name: userData?.fullName ?? '',
    email: normalizedEmail,
    password: userData.password,
    role: userData?.role ?? 'Student',
    enrollmentId: userData?.enrollmentId ?? '',
    department: userData?.department ?? '',
  })

  console.log('AuthService register API response:', response)

  const nextEmail = response?.data?.data?.email ?? normalizedEmail
  storePendingRegisterEmail(nextEmail)

  return response.data
}

export async function verifyRegisterOtp(email, otp) {
  const normalizedEmail = String(email ?? '').trim().toLowerCase()

  if (!normalizedEmail || !otp) {
    throw new Error('Email and OTP are required.')
  }

  const response = await api.post('/auth/verify-register-otp', {
    email: normalizedEmail,
    otp,
  })

  const user = response?.data?.user ?? null
  const token = response?.data?.token ?? null

  console.log('AuthService verifyRegisterOtp API response:', response)

  if (user && token) {
    storeAuthSession(user, token)
    clearPendingRegisterEmail()
  }

  return response.data
}

export function logout() {
  removeStoredValue(TOKEN_STORAGE_KEY)
  removeStoredValue(CURRENT_USER_STORAGE_KEY)
  removeStoredValue(CURRENT_ROLE_STORAGE_KEY)
  clearPendingLoginEmail()
}

export async function getCurrentUser() {
  const token = typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_STORAGE_KEY) : null
  const currentUser = readStoredValue(CURRENT_USER_STORAGE_KEY, null)

  if (token && currentUser) {
    return delay({
      success: true,
      token,
      user: clone(currentUser),
      data: clone(currentUser),
    })
  }

  return delay({
    success: true,
    token: null,
    user: null,
    data: null,
  })
}
