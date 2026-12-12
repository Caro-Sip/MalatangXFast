import { Inject, Injectable } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import bcrypt from 'bcryptjs'
import { PrismaService } from '../prisma/prisma.service'
import { AppError } from '../common/errors'
import { serializeUser } from '../common/serializers'
import { getJwtSecret } from '../common/guards/jwt-auth.guard'
import type { RegisterDto } from './auth.dto'

@Injectable()
export class AuthService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(JwtService) private readonly jwtService: JwtService,
  ) {}

  private async signToken(user: {
    id: number
    role: 'customer' | 'staff' | 'admin'
    email: string
    tokenVersion: number
  }) {
    return this.jwtService.signAsync(
      {
        userId: user.id,
        role: user.role,
        email: user.email,
        tokenVersion: user.tokenVersion,
      },
      { secret: getJwtSecret(), expiresIn: '7d' },
    )
  }

  async register(input: RegisterDto) {
    const email = input.email.trim().toLowerCase()
    const existing = await this.prisma.user.findUnique({ where: { email } })
    if (existing) {
      throw new AppError(409, 'email_already_registered', 'Email already registered.')
    }

    const passwordHash = await bcrypt.hash(input.password, 10)
    const user = await this.prisma.user.create({
      data: {
        name: input.name.trim(),
        email,
        phone: input.phone.trim(),
        passwordHash,
        role: 'customer',
      },
    })

    const token = await this.signToken(user)
    return { token, user: serializeUser(user) }
  }

  async login(emailRaw: string, password: string) {
    const email = emailRaw.trim().toLowerCase()
    const user = await this.prisma.user.findUnique({ where: { email } })

    if (!user) {
      throw new AppError(401, 'invalid_credentials', 'Email or password is incorrect.')
    }

    const valid = await bcrypt.compare(password, user.passwordHash)
    if (!valid) {
      throw new AppError(401, 'invalid_credentials', 'Email or password is incorrect.')
    }

    const token = await this.signToken(user)
    return { token, user: serializeUser(user) }
  }

  async getCurrentUser(userId: number) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      throw new AppError(401, 'unauthorized', 'User account no longer exists.')
    }
    return serializeUser(user)
  }

  async logout(userId: number) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } },
    })
  }
}
