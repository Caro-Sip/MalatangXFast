import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import type { UserRole } from '@prisma/client'
import { AppError } from '../lib/errors.js'

export interface AuthTokenPayload {
  userId: number
  role: UserRole
  email: string
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthTokenPayload
    }
  }
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set')
  }
  return secret
}

export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' })
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return next(new AppError(401, 'unauthorized', 'Authentication required.'))
  }

  const token = header.slice('Bearer '.length).trim()
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as AuthTokenPayload
    req.user = decoded
    return next()
  } catch {
    return next(new AppError(401, 'invalid_token', 'Invalid or expired authentication token.'))
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError(401, 'unauthorized', 'Authentication required.'))
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'forbidden', 'You do not have permission to perform this action.'))
    }
    return next()
  }
}
