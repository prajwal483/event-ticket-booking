import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as authApi from '../api/auth'
import { TOKEN_KEY, UNAUTHORIZED_EVENT } from '../api/client'
import type { AuthResponse, User } from '../api/types'

const USER_KEY = 'etb.user'

interface AuthState {
  user: User | null
  login(email: string, password: string): Promise<void>
  register(name: string, email: string, password: string): Promise<void>
  logout(): void
}

const AuthContext = createContext<AuthState | null>(null)

function storedUser(): User | null {
  const raw = localStorage.getItem(USER_KEY)
  return raw && localStorage.getItem(TOKEN_KEY) ? (JSON.parse(raw) as User) : null
}

/** Keeps the logged-in user (and their token) in state and localStorage. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(storedUser)

  const signIn = useCallback(({ token, user }: AuthResponse) => {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    setUser(user)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setUser(null)
  }, [])

  // The API client announces expired or invalid tokens; treat that as a logout.
  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, logout)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, logout)
  }, [logout])

  const value = useMemo<AuthState>(
    () => ({
      user,
      login: async (email, password) => signIn(await authApi.login(email, password)),
      register: async (name, email, password) => signIn(await authApi.register(name, email, password)),
      logout,
    }),
    [user, signIn, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>')
  return auth
}
