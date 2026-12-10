import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi } from 'vitest'
import type { User } from '../api/types'
import { AuthProvider } from '../auth/AuthContext'

/** Pretends a user is already logged in, the same way AuthProvider persists them. */
export function signInAs(user: Partial<User> = {}) {
  const full: User = { id: 'u1', name: 'Asha', email: 'asha@example.com', role: 'USER', ...user }
  localStorage.setItem('etb.token', 'test-token')
  localStorage.setItem('etb.user', JSON.stringify(full))
  return full
}

/** Renders `ui` at `path` inside the app's providers, with extra routes to observe redirects. */
export function renderAt(path: string, ui: ReactElement, extraRoutes: Record<string, ReactElement> = {}) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={path} element={ui} />
          {Object.entries(extraRoutes).map(([p, el]) => (
            <Route key={p} path={p} element={el} />
          ))}
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

/** Makes the next fetch calls resolve with the given JSON responses, in order. */
export function mockFetch(...responses: Array<{ status?: number; body?: unknown }>) {
  const spy = vi.spyOn(globalThis, 'fetch')
  for (const { status = 200, body } of responses) {
    spy.mockResolvedValueOnce(
      new Response(body === undefined ? null : JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
  }
  return spy
}
