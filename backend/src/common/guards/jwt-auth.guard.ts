import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import type { UserRole } from '@prisma/client'
import type { Request } from 'express'
import { PrismaService } from '../../prisma/prisma.service'
import { AppError } from '../errors'

export interface AuthTokenPayload {
  userId: number
  role: UserRole
  email: string
  tokenVersion: number
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 16 || secret === 'replace-with-a-long-random-secret') {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET must be set to a strong secret in production')
    }
  }
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set')
  }
  return secret
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Inject(JwtService) private readonly jwtService: JwtService,
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request & { user?: AuthTokenPayload }>()
    const header = req.headers.authorization
    if (!header?.startsWith('Bearer ')) {
      throw new AppError(401, 'unauthorized', 'Authentication required.')
    }

    const token = header.slice('Bearer '.length).trim()
    let decoded: AuthTokenPayload
    try {
      decoded = await this.jwtService.verifyAsync<AuthTokenPayload>(token, {
        secret: getJwtSecret(),
      })
    } catch {
      throw new AppError(401, 'invalid_token', 'Invalid or expired authentication token.')
    }

    // Verify user still exists and token was not invalidated by logout
    const user = await this.prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, role: true, email: true, tokenVersion: true },
    })

    if (!user || user.tokenVersion !== decoded.tokenVersion) {
      throw new AppError(401, 'invalid_token', 'Invalid or expired authentication token.')
    }

    req.user = {
      userId: user.id,
      role: user.role,
      email: user.email,
      tokenVersion: user.tokenVersion,
    }
    return true
  }
}
