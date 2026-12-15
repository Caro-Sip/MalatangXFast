import 'reflect-metadata'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { Test } from '@nestjs/testing'
import { ValidationPipe, type INestApplication } from '@nestjs/common'
import type { Express } from 'express'
import helmet from 'helmet'
import * as argon2 from 'argon2'
import { AppModule } from '../app.module'
import { AllExceptionsFilter } from '../common/filters/all-exceptions.filter'
import { PrismaService } from '../prisma/prisma.service'

async function createMockPrisma() {
  const users: Array<{
    id: number
    name: string
    email: string
    phone: string
    passwordHash: string
    role: 'customer' | 'staff' | 'admin'
    tokenVersion: number
    createdAt: Date
    updatedAt: Date
  }> = []

  const hash = await argon2.hash('password123')
  users.push(
    {
      id: 1,
      name: 'Customer One',
      email: 'cust1@example.com',
      phone: '012-111-111',
      passwordHash: hash,
      role: 'customer',
      tokenVersion: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 2,
      name: 'Customer Two',
      email: 'cust2@example.com',
      phone: '012-222-222',
      passwordHash: hash,
      role: 'customer',
      tokenVersion: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 3,
      name: 'Admin User',
      email: 'admin@example.com',
      phone: '012-333-333',
      passwordHash: hash,
      role: 'admin',
      tokenVersion: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  )

  return {
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
    user: {
      findUnique: vi.fn(async ({ where }: { where: { id?: number; email?: string } }) => {
        if (where.id !== undefined) return users.find((u) => u.id === where.id) ?? null
        if (where.email !== undefined) return users.find((u) => u.email === where.email) ?? null
        return null
      }),
      findMany: vi.fn(async () => users),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const created = {
          id: users.length + 1,
          name: String(data.name),
          email: String(data.email),
          phone: String(data.phone),
          passwordHash: String(data.passwordHash),
          role: (data.role as 'customer' | 'staff' | 'admin') ?? 'customer',
          tokenVersion: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        }
        users.push(created)
        return created
      }),
      update: vi.fn(async ({ where, data }: { where: { id: number }; data: Record<string, unknown> }) => {
        const u = users.find((x) => x.id === where.id)!
        if (data.tokenVersion && typeof data.tokenVersion === 'object' && 'increment' in data.tokenVersion) {
          u.tokenVersion += 1
        }
        return u
      }),
    },
    ingredient: {
      findMany: vi.fn(async () => {
        throw new Error('Simulated unexpected database failure with internal details')
      }),
    },
    order: {
      findUnique: vi.fn(async ({ where }: { where: { id: number } }) => {
        if (where.id === 9001) {
          return {
            id: 9001,
            customerId: 1,
            status: 'pending',
            cutlery: false,
            totalPrice: 1.25,
            pickupName: 'Customer One',
            pickupEmail: 'cust1@example.com',
            pickupPhone: '012-111-111',
            declineReason: null,
            createdAt: new Date(),
            updatedAt: new Date(),
            bowls: [],
          }
        }
        return null
      }),
    },
  }
}

describe('NestJS Week 9 Security Controls', () => {
  let app: INestApplication

  beforeAll(async () => {
    process.env.JWT_SECRET = 'test-jwt-secret-key-min-32-chars!!'
    process.env.CORS_ORIGIN = 'http://localhost:5173'

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(await createMockPrisma())
      .compile()

    app = moduleRef.createNestApplication()
    const expressApp = app.getHttpAdapter().getInstance() as Express
    expressApp.set('trust proxy', 1)
    app.use(helmet())
    app.enableCors({ origin: process.env.CORS_ORIGIN, credentials: true })
    app.setGlobalPrefix('api')
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    )
    app.useGlobalFilters(new AllExceptionsFilter())
    await app.init()
  })

  afterAll(async () => {
    await app.close()
  })

  it('sets Helmet security headers and hides X-Powered-By (A05)', async () => {
    const res = await request(app.getHttpServer()).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['x-powered-by']).toBeUndefined()
  })

  it('rejects mass assignment of role during /api/auth/register (A01)', async () => {
    const res = await request(app.getHttpServer()).post('/api/auth/register').send({
      name: 'Attacker',
      email: 'attacker@example.com',
      phone: '012-999-000',
      password: 'password123',
      role: 'admin',
    })
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('validation_error')
  })

  it('never leaks passwordHash or tokenVersion in /api/auth/login, /api/auth/me, or /api/users (A02)', async () => {
    const server = app.getHttpServer()
    const loginRes = await request(server).post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'password123',
    })
    expect(loginRes.status).toBe(200)
    expect(loginRes.body.user.passwordHash).toBeUndefined()
    expect(loginRes.body.user.tokenVersion).toBeUndefined()

    const meRes = await request(server)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`)
    expect(meRes.status).toBe(200)
    expect(meRes.body.user.passwordHash).toBeUndefined()

    const usersRes = await request(server)
      .get('/api/users')
      .set('Authorization', `Bearer ${loginRes.body.token}`)
    expect(usersRes.status).toBe(200)
    expect(usersRes.body.users[0].passwordHash).toBeUndefined()
  })

  it('blocks IDOR on GET /api/orders/:id with 403 forbidden and enforces RBAC (A01)', async () => {
    const server = app.getHttpServer()
    const loginCust2 = await request(server).post('/api/auth/login').send({
      email: 'cust2@example.com',
      password: 'password123',
    })
    expect(loginCust2.status).toBe(200)

    // Customer 2 tries to read Customer 1's order #9001
    const idorRes = await request(server)
      .get('/api/orders/9001')
      .set('Authorization', `Bearer ${loginCust2.body.token}`)
    expect(idorRes.status).toBe(403)
    expect(idorRes.body.error).toBe('forbidden')

    // Customer 2 tries to access admin endpoint
    const rbacRes = await request(server)
      .get('/api/users')
      .set('Authorization', `Bearer ${loginCust2.body.token}`)
    expect(rbacRes.status).toBe(403)
    expect(rbacRes.body.error).toBe('forbidden')
  })

  it('returns plain 500 without leaking stack traces on unhandled errors (A05)', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await request(app.getHttpServer()).get('/api/menu')
    consoleSpy.mockRestore()

    expect(res.status).toBe(500)
    expect(res.body).toEqual({
      error: 'internal_server_error',
      message: 'An unexpected error occurred.',
    })
    expect(JSON.stringify(res.body)).not.toContain('Simulated unexpected database failure')
  })

  it('rate-limits /api/auth/login after 5 attempts per minute with 429 (A07)', async () => {
    const server = app.getHttpServer()
    // Use a distinct forwarded IP so earlier login calls in this suite don't count toward this test IP
    for (let i = 0; i < 5; i++) {
      const attempt = await request(server)
        .post('/api/auth/login')
        .set('X-Forwarded-For', '203.0.113.99')
        .send({ email: 'cust1@example.com', password: 'wrong' })
      expect(attempt.status).toBe(401)
    }

    const blocked = await request(server)
      .post('/api/auth/login')
      .set('X-Forwarded-For', '203.0.113.99')
      .send({ email: 'cust1@example.com', password: 'wrong' })
    expect(blocked.status).toBe(429)
    expect(blocked.body.error).toBe('too_many_requests')
  })
})
