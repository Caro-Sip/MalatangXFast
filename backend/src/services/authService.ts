import bcrypt from 'bcryptjs'
import { prisma } from '../lib/prisma.js'
import { AppError } from '../lib/errors.js'
import { serializeUser } from '../lib/serializers.js'
import { signAuthToken } from '../middleware/auth.js'

export interface RegisterInput {
  name: string
  email: string
  phone: string
  password: string
}

export async function registerUser(input: RegisterInput) {
  const email = input.email.trim().toLowerCase()
  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    throw new AppError(409, 'email_already_registered', 'Email already registered.')
  }

  const passwordHash = await bcrypt.hash(input.password, 10)
  const user = await prisma.user.create({
    data: {
      name: input.name.trim(),
      email,
      phone: input.phone.trim(),
      passwordHash,
      role: 'customer',
    },
  })

  const token = signAuthToken({ userId: user.id, role: user.role, email: user.email })
  return { token, user: serializeUser(user) }
}

export async function loginUser(emailRaw: string, password: string) {
  const email = emailRaw.trim().toLowerCase()
  const user = await prisma.user.findUnique({ where: { email } })

  // Generic error message per spec: never reveal whether email or password was wrong
  if (!user) {
    throw new AppError(401, 'invalid_credentials', 'Email or password is incorrect.')
  }

  const valid = await bcrypt.compare(password, user.passwordHash)
  if (!valid) {
    throw new AppError(401, 'invalid_credentials', 'Email or password is incorrect.')
  }

  const token = signAuthToken({ userId: user.id, role: user.role, email: user.email })
  return { token, user: serializeUser(user) }
}

export async function getCurrentUser(userId: number) {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) {
    throw new AppError(401, 'unauthorized', 'User account no longer exists.')
  }
  return serializeUser(user)
}
