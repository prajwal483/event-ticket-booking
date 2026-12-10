import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { ProtectedRoute } from './ProtectedRoute'

/** Shows its children only to admins. The API enforces this too; this just avoids a dead-end page. */
export function AdminRoute({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  return (
    <ProtectedRoute>
      {user?.role === 'ADMIN' ? children : <Navigate to="/" replace />}
    </ProtectedRoute>
  )
}
