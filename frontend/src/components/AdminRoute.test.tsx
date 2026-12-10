import { screen } from '@testing-library/react'
import { renderAt, signInAs } from '../test/utils'
import { AdminRoute } from './AdminRoute'
import { ProtectedRoute } from './ProtectedRoute'

describe('route guards', () => {
  it('sends a visitor who is not logged in to the login page', () => {
    renderAt('/bookings', <ProtectedRoute><p>My bookings</p></ProtectedRoute>, { '/login': <p>Login screen</p> })

    expect(screen.getByText('Login screen')).toBeInTheDocument()
  })

  it('sends a regular user away from the admin page', () => {
    signInAs({ role: 'USER' })
    renderAt('/admin', <AdminRoute><p>Admin panel</p></AdminRoute>, { '/': <p>Events home</p> })

    expect(screen.getByText('Events home')).toBeInTheDocument()
    expect(screen.queryByText('Admin panel')).not.toBeInTheDocument()
  })

  it('lets an admin in', () => {
    signInAs({ role: 'ADMIN' })
    renderAt('/admin', <AdminRoute><p>Admin panel</p></AdminRoute>)

    expect(screen.getByText('Admin panel')).toBeInTheDocument()
  })
})
