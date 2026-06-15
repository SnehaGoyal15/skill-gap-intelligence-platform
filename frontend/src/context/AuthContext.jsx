import { useEffect, useMemo, useState } from 'react'
import { api, TOKEN_STORAGE_KEY } from '../services/api.js'
import {
  getCurrentUser,
  login as loginRequest,
  logout as clearAuthToken,
  register as registerRequest,
  verifyRegisterOtp as verifyRegisterOtpRequest,
  verifyLoginOtp as verifyLoginOtpRequest,
  storeAuthSession,
} from '../services/authService.js'
import { AuthContext } from './authContext.js'
export { AuthContext } from './authContext.js'

function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const initializeAuth = async () => {
      const token = window.localStorage.getItem(TOKEN_STORAGE_KEY)

      if (!token) {
        setLoading(false)
        return
      }

      try {
        const currentUser = await getCurrentUser()
        setUser(currentUser?.user ?? currentUser ?? null)
      } catch {
        clearAuthToken()
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    initializeAuth()
  }, [])

  const login = async (email, password) => {
    setLoading(true)

    try {
      const response = await loginRequest(email, password)
      console.log('AuthContext login() response:', response)
      return response
    } finally {
      setLoading(false)
    }
  }

  const verifyLoginOtp = async (email, otp) => {
    setLoading(true)

    try {
      const response = await verifyLoginOtpRequest(email, otp)
      console.log('AuthContext verifyLoginOtp() response:', response)
      const nextUser = response?.user ?? null

      if (response?.token && nextUser) {
        storeAuthSession(nextUser, response.token)
        setUser(nextUser)
      }

      return response
    } finally {
      setLoading(false)
    }
  }

  const register = async (userData) => {
    setLoading(true)

    try {
      const response = await registerRequest(userData)
      console.log('AuthContext register() response:', response)
      return response
    } finally {
      setLoading(false)
    }
  }

  const verifyRegisterOtp = async (email, otp) => {
    setLoading(true)

    try {
      const response = await verifyRegisterOtpRequest(email, otp)
      console.log('AuthContext verifyRegisterOtp() response:', response)
      const nextUser = response?.user ?? null

      if (response?.token && nextUser) {
        storeAuthSession(nextUser, response.token)
        setUser(nextUser)
      }

      return response
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    clearAuthToken()
    setUser(null)
    api.defaults.headers.common.Authorization = undefined
  }

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      verifyRegisterOtp,
      verifyLoginOtp,
      register,
      logout,
      isAuthenticated: Boolean(user),
    }),
    [loading, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
