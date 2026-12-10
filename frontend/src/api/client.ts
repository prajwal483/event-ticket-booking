export const TOKEN_KEY = 'etb.token'
export const UNAUTHORIZED_EVENT = 'etb:unauthorized'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000'

/** An error response from the API, carrying its `{ error: { code, message } }` body. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

type ApiInit = Omit<RequestInit, 'body'> & { json?: unknown }

/**
 * Calls the API with the stored bearer token. Throws ApiError for non-2xx
 * responses and announces a 401 so the app can log the user out.
 */
export async function apiFetch<T>(path: string, init: ApiInit = {}): Promise<T> {
  const { json, headers, ...rest } = init
  const token = localStorage.getItem(TOKEN_KEY)
  const response = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      ...(json !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    body: json === undefined ? undefined : JSON.stringify(json),
  })

  if (response.status === 204) return undefined as T
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && token) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    throw new ApiError(
      response.status,
      body?.error?.code ?? 'UNKNOWN',
      body?.error?.message ?? 'Something went wrong. Please try again.',
    )
  }
  return body as T
}

/** A readable message for any error thrown while calling the API. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'Could not reach the server. Is the backend running?'
}
