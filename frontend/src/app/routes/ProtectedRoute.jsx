import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/controllers/AuthContext'

/**
 * Wrap a route to require login, optionally limited to roles:
 *   <ProtectedRoute roles={['SHOP_OWNER']}><ShopDashboard /></ProtectedRoute>
 */
export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="page-loading">Loading…</div>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="container narrow empty">
        <h2>Not allowed</h2>
        <p>Your account does not have access to this page.</p>
      </div>
    )
  }
  return children
}
