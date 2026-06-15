import { Navigate, Outlet } from 'react-router-dom'
import Loader from '../components/common/Loader.jsx'
import { ROUTES } from '../constants/routes.js'
import { useAuth } from '../hooks/useAuth.js'

function normalizeRole(role) {
  return String(role ?? '').toLowerCase()
}

export default function ProtectedRoute({ children, roles = [] }) {
  const { isAuthenticated, loading, user } = useAuth()

  if (loading) {
    return <Loader label="Checking session..." />
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />
  }

  if (roles.length > 0) {
    const currentRole = normalizeRole(user?.role ?? user?.userType)
    const allowedRoles = roles.map(normalizeRole)

    if (!allowedRoles.includes(currentRole)) {
      return <Navigate to={ROUTES.DASHBOARD} replace />
    }
  }

  return children ?? <Outlet />
}
