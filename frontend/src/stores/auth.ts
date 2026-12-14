import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type { User, UserRole } from '@/types'
import { apiRequest } from '@/api/http'
import { clearToken, getToken, setToken } from '@/api/token'

export function defaultRouteFor(role?: UserRole | null): string {
  switch (role) {
    case 'staff':
      return '/staff/orders'
    case 'admin':
      return '/admin/inventory'
    case 'customer':
      return '/build'
    default:
      return '/'
  }
}

interface AuthResponse {
  token: string
  user: User
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const isInitializing = ref(false)

  const role = computed<UserRole | null>(() => user.value?.role ?? null)
  const isAuthenticated = computed(() => !!user.value)

  function clearSession() {
    clearToken()
    user.value = null
  }

  async function initialize(): Promise<void> {
    const token = getToken()
    if (!token) {
      user.value = null
      return
    }

    isInitializing.value = true
    try {
      const res = await apiRequest<{ user: User }>('GET', '/auth/me')
      user.value = res.user
    } catch {
      clearSession()
    } finally {
      isInitializing.value = false
    }
  }

  async function login(email: string, password: string): Promise<User> {
    if (!email || !password) {
      throw new Error('Email and password are required')
    }

    const res = await apiRequest<AuthResponse>('POST', '/auth/login', {
      email: email.trim().toLowerCase(),
      password,
    })
    setToken(res.token)
    user.value = res.user
    return res.user
  }

  async function register(payload: {
    name: string
    email: string
    phone: string
    password: string
  }): Promise<User> {
    if (!payload.email || !payload.password) {
      throw new Error('Invalid signup data')
    }

    const res = await apiRequest<AuthResponse>('POST', '/auth/register', {
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone.trim(),
      password: payload.password,
    })
    setToken(res.token)
    user.value = res.user
    return res.user
  }

  async function logout(): Promise<void> {
    try {
      if (getToken()) {
        await apiRequest<void>('POST', '/auth/logout', {})
      }
    } catch {
      // Ignore network/401 errors while logging out client-side
    } finally {
      clearSession()
    }
  }

  return {
    user,
    isInitializing,
    role,
    isAuthenticated,
    clearSession,
    initialize,
    login,
    register,
    logout,
  }
})
