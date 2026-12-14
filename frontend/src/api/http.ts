import { getToken } from './token'

export const API_BASE_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'

const REQUEST_TIMEOUT_MS = 15_000

export interface ApiIssue {
  path: string
  message: string
}

export interface ApiErrorBody {
  error?: string
  message?: string
  details?: Record<string, unknown>
  issues?: ApiIssue[]
}

export class ApiError extends Error {
  status: number
  code: string
  details?: Record<string, unknown>
  issues?: ApiIssue[]

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, unknown>,
    issues?: ApiIssue[],
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
    this.issues = issues
  }
}

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

type UnauthorizedHandler = () => void

let unauthorizedHandler: UnauthorizedHandler | null = null

/** Injected from main.ts: clears the session and redirects to /login. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler
}

// Auth endpoints report their own 401s (bad credentials / expired token on init / logout).
function isAuthPath(path: string): boolean {
  return path === '/auth' || path.startsWith('/auth/')
}

async function parseBody(res: Response): Promise<unknown> {
  const text = await res.text()
  if (!text) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

export async function apiRequest<T>(method: HttpMethod, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  let res: Response
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })
  } catch {
    throw new ApiError(0, 'network_error', "We couldn't reach the server. Please try again.")
  } finally {
    clearTimeout(timer)
  }

  if (res.status === 204) return undefined as T

  const data = await parseBody(res)

  if (!res.ok) {
    const err = (data ?? {}) as ApiErrorBody
    const apiError = new ApiError(
      res.status,
      typeof err.error === 'string' ? err.error : 'unknown_error',
      typeof err.message === 'string' ? err.message : `Request failed (${res.status}).`,
      err.details,
      err.issues,
    )
    if (res.status === 401 && !isAuthPath(path) && unauthorizedHandler) {
      unauthorizedHandler()
    }
    throw apiError
  }

  return data as T
}

export const api = {
  get: <T>(path: string) => apiRequest<T>('GET', path),
  post: <T>(path: string, body?: unknown) => apiRequest<T>('POST', path, body ?? {}),
  patch: <T>(path: string, body: unknown) => apiRequest<T>('PATCH', path, body),
  delete: <T>(path: string) => apiRequest<T>('DELETE', path),
}
