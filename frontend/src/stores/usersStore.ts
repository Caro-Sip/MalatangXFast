import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { User, UserRole } from '@/types'
import { ApiError, apiRequest } from '@/api/http'

export class UserEmailExistsError extends Error {
  status = 409

  constructor(message = 'This email is already registered.') {
    super(message)
    this.name = 'UserEmailExistsError'
  }
}

export class UserGuardError extends Error {
  status = 409

  constructor(message: string) {
    super(message)
    this.name = 'UserGuardError'
  }
}

export interface CreateUserInput {
  name: string
  email: string
  phone: string
  role: UserRole
  password: string
}

export interface UpdateUserInput {
  name?: string
  email?: string
  phone?: string
  role?: UserRole
  password?: string
}

function mapUserApiError(err: unknown): never {
  if (err instanceof ApiError && err.status === 409) {
    if (err.code === 'email_already_registered') {
      throw new UserEmailExistsError(err.message)
    }
    if (err.code === 'last_admin' || err.code === 'cannot_delete_self') {
      throw new UserGuardError(err.message)
    }
  }
  throw err
}

export const useUsersStore = defineStore('users', () => {
  const users = ref<User[]>([])
  const isLoading = ref(false)

  async function fetch(search?: string) {
    isLoading.value = true
    try {
      const query = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''
      const res = await apiRequest<{ users: User[] }>('GET', `/users${query}`)
      users.value = res.users
    } finally {
      isLoading.value = false
    }
  }

  async function create(input: CreateUserInput): Promise<User> {
    try {
      const res = await apiRequest<{ user: User }>('POST', '/users', {
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone.trim(),
        role: input.role,
        password: input.password,
      })
      users.value.push(res.user)
      return res.user
    } catch (err: unknown) {
      mapUserApiError(err)
    }
  }

  async function update(id: string | number, patch: UpdateUserInput): Promise<User> {
    const body: Record<string, unknown> = {}
    if (patch.name !== undefined) body.name = patch.name.trim()
    if (patch.email !== undefined) body.email = patch.email.trim().toLowerCase()
    if (patch.phone !== undefined) body.phone = patch.phone.trim()
    if (patch.role !== undefined) body.role = patch.role
    if (patch.password) body.password = patch.password

    try {
      const res = await apiRequest<{ user: User }>('PATCH', `/users/${id}`, body)
      const idx = users.value.findIndex((u) => String(u.id) === String(id))
      if (idx !== -1) users.value[idx] = res.user
      return res.user
    } catch (err: unknown) {
      mapUserApiError(err)
    }
  }

  async function remove(
    id: string | number,
    currentUserId?: string | number | null,
  ): Promise<void> {
    if (
      currentUserId !== undefined &&
      currentUserId !== null &&
      String(id) === String(currentUserId)
    ) {
      throw new UserGuardError('You cannot delete your own account.')
    }

    try {
      await apiRequest<void>('DELETE', `/users/${id}`)
      users.value = users.value.filter((u) => String(u.id) !== String(id))
    } catch (err: unknown) {
      mapUserApiError(err)
    }
  }

  return {
    users,
    isLoading,
    fetch,
    create,
    update,
    remove,
  }
})
