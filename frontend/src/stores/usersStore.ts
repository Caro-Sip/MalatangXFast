import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { User, UserRole } from '@/types'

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

function createSeedUsers(): User[] {
  return [
    {
      id: 1,
      name: 'Admin User',
      email: 'admin@malatangxfast.com',
      phone: '012-000-001',
      role: 'admin',
    },
    {
      id: 2,
      name: 'Kitchen Staff',
      email: 'staff@malatangxfast.com',
      phone: '012-000-002',
      role: 'staff',
    },
    {
      id: 3,
      name: 'Sokha Chan',
      email: 'sokha@example.com',
      phone: '012-345-678',
      role: 'customer',
    },
    {
      id: 4,
      name: 'Dara Kem',
      email: 'dara@example.com',
      phone: '017-987-654',
      role: 'customer',
    },
  ]
}

export const useUsersStore = defineStore('users', () => {
  const users = ref<User[]>(createSeedUsers())
  const isLoading = ref(false)
  let nextUserId = 5

  async function fetch() {
    isLoading.value = true
    try {
      // Mocked in-memory list; ready for GET /api/users wiring later.
    } finally {
      isLoading.value = false
    }
  }

  async function create(input: CreateUserInput): Promise<User> {
    const emailNorm = input.email.trim().toLowerCase()
    if (users.value.some((u) => u.email.toLowerCase() === emailNorm)) {
      throw new UserEmailExistsError()
    }

    const created: User = {
      id: nextUserId++,
      name: input.name.trim(),
      email: emailNorm,
      phone: input.phone.trim(),
      role: input.role,
    }
    users.value.push(created)
    return created
  }

  async function update(id: string | number, patch: UpdateUserInput): Promise<User> {
    const idx = users.value.findIndex((u) => String(u.id) === String(id))
    if (idx === -1) {
      throw new Error('User not found.')
    }
    const current = users.value[idx]!

    const nextEmail =
      patch.email !== undefined ? patch.email.trim().toLowerCase() : current.email
    if (
      users.value.some(
        (u) => String(u.id) !== String(id) && u.email.toLowerCase() === nextEmail,
      )
    ) {
      throw new UserEmailExistsError()
    }

    const nextRole = patch.role ?? current.role
    if (current.role === 'admin' && nextRole !== 'admin') {
      const adminCount = users.value.filter((u) => u.role === 'admin').length
      if (adminCount <= 1) {
        throw new UserGuardError('Cannot demote the last remaining admin.')
      }
    }

    const updated: User = {
      id: current.id,
      name: patch.name !== undefined ? patch.name.trim() : current.name,
      email: nextEmail,
      phone: patch.phone !== undefined ? patch.phone.trim() : current.phone,
      role: nextRole,
    }
    users.value[idx] = updated
    return updated
  }

  async function remove(
    id: string | number,
    currentUserId?: string | number | null,
  ): Promise<void> {
    if (currentUserId !== undefined && currentUserId !== null && String(id) === String(currentUserId)) {
      throw new UserGuardError('You cannot delete your own account.')
    }

    const target = users.value.find((u) => String(u.id) === String(id))
    if (!target) {
      throw new Error('User not found.')
    }

    if (target.role === 'admin') {
      const adminCount = users.value.filter((u) => u.role === 'admin').length
      if (adminCount <= 1) {
        throw new UserGuardError('Cannot delete the last remaining admin.')
      }
    }

    users.value = users.value.filter((u) => String(u.id) !== String(id))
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
