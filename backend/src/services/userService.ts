import bcrypt from 'bcryptjs'
import type { UserRole } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { AppError } from '../lib/errors.js'
import { serializeUser } from '../lib/serializers.js'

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

export async function listUsers(search?: string) {
  const term = search?.trim()
  const users = await prisma.user.findMany({
    where: term
      ? {
          OR: [
            { name: { contains: term, mode: 'insensitive' } },
            { email: { contains: term, mode: 'insensitive' } },
          ],
        }
      : undefined,
    orderBy: { id: 'asc' },
  })
  return users.map(serializeUser)
}

export async function createUser(input: CreateUserInput) {
  const email = input.email.trim().toLowerCase()
  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    throw new AppError(409, 'email_already_registered', 'Email already registered.')
  }

  const passwordHash = await bcrypt.hash(input.password, 10)
  const created = await prisma.user.create({
    data: {
      name: input.name.trim(),
      email,
      phone: input.phone.trim(),
      role: input.role,
      passwordHash,
    },
  })

  return serializeUser(created)
}

export async function updateUser(targetId: number, input: UpdateUserInput) {
  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.user.findUnique({ where: { id: targetId } })
    if (!existing) {
      throw new AppError(404, 'user_not_found', 'User not found.')
    }

    if (input.email) {
      const normalizedEmail = input.email.trim().toLowerCase()
      if (normalizedEmail !== existing.email) {
        const conflict = await tx.user.findUnique({ where: { email: normalizedEmail } })
        if (conflict) {
          throw new AppError(409, 'email_already_registered', 'Email already registered.')
        }
      }
    }

    // Prevent demoting the last remaining admin
    if (existing.role === 'admin' && input.role && input.role !== 'admin') {
      const adminCount = await tx.user.count({ where: { role: 'admin' } })
      if (adminCount <= 1) {
        throw new AppError(409, 'last_admin', 'Cannot demote the last remaining admin.')
      }
    }

    const passwordHash = input.password ? await bcrypt.hash(input.password, 10) : undefined

    return tx.user.update({
      where: { id: targetId },
      data: {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.email !== undefined ? { email: input.email.trim().toLowerCase() } : {}),
        ...(input.phone !== undefined ? { phone: input.phone.trim() } : {}),
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(passwordHash !== undefined ? { passwordHash } : {}),
      },
    })
  })

  return serializeUser(updated)
}

export async function deleteUser(targetId: number, actingAdminId: number) {
  if (targetId === actingAdminId) {
    throw new AppError(409, 'cannot_delete_self', 'You cannot delete your own account.')
  }

  await prisma.$transaction(async (tx) => {
    const existing = await tx.user.findUnique({ where: { id: targetId } })
    if (!existing) {
      throw new AppError(404, 'user_not_found', 'User not found.')
    }

    if (existing.role === 'admin') {
      const adminCount = await tx.user.count({ where: { role: 'admin' } })
      if (adminCount <= 1) {
        throw new AppError(409, 'last_admin', 'Cannot delete the last remaining admin.')
      }
    }

    // Explicitly detach orders before deleting user (also enforced by ON DELETE SET NULL)
    await tx.order.updateMany({
      where: { customerId: targetId },
      data: { customerId: null },
    })

    await tx.user.delete({ where: { id: targetId } })
  })
}
