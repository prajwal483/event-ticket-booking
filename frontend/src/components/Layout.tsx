import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Brand } from './Brand'
import { Button } from './ui'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `nav-link${isActive ? ' active' : ''}`

export function Layout() {
  const { user, logout } = useAuth()
  return (
    <div className="min-h-screen">
      <header className="app-header">
        <nav className="app-nav" aria-label="Main navigation">
          <Brand />
          <div className="nav-links">
            <NavLink to="/" end className={linkClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={linkClass}>
              My Bookings
            </NavLink>
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" className={linkClass}>
                Admin
              </NavLink>
            )}
          </div>
          <div className="nav-account">
            <span className="account-name">
              {user?.name}
              {user?.role === 'ADMIN' && (
                <span className="admin-tag">/ Admin</span>
              )}
            </span>
            <Button variant="ghost" onClick={logout}>
              Log out
            </Button>
          </div>
        </nav>
      </header>
      <main className="app-main">
        <Outlet />
        <footer className="app-footer">
          <span>TICKETLY / MAKE A PLAN.</span>
          <span>ALL TIMES IN IST / PRICES IN INR</span>
        </footer>
      </main>
    </div>
  )
}
