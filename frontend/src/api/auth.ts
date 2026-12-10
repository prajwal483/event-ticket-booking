import { apiFetch } from './client'
import type { AuthResponse } from './types'

export function login(email: string, password: string) {
  return apiFetch<AuthResponse>('/api/auth/login', { method: 'POST', json: { email, password } })
}

export function register(name: string, email: string, password: string) {
  return apiFetch<AuthResponse>('/api/auth/register', { method: 'POST', json: { name, email, password } })
}
