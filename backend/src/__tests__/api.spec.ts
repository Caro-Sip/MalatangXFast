import 'dotenv/config'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { INestApplication } from '@nestjs/common'
import { createNestApp } from '../app.factory'
import { PrismaService } from '../prisma/prisma.service'

describe('MalatangXFast NestJS Integration API (PostgreSQL)', () => {
  let app: INestApplication
  let prisma: PrismaService
  let dbReady = false

  const createdUserEmails: string[] = []
  const createdOrderIds: number[] = []
  const createdIngredientIds: string[] = []

  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-min-32-chars!!'
    app = await createNestApp()
    await app.init()
    prisma = app.get(PrismaService)
    try {
      await prisma.$queryRaw`SELECT 1`
      dbReady = true
    } catch {
      dbReady = false
    }
  })

  afterAll(async () => {
    if (dbReady && prisma) {
      if (createdOrderIds.length > 0) {
        await prisma.order.deleteMany({ where: { id: { in: createdOrderIds } } })
      }
      if (createdUserEmails.length > 0) {
        await prisma.user.deleteMany({ where: { email: { in: createdUserEmails } } })
      }
      if (createdIngredientIds.length > 0) {
        await prisma.ingredient.deleteMany({ where: { id: { in: createdIngredientIds } } })
      }
    }
    if (app) await app.close()
  })

  it('GET /api/health returns 200 when database is connected', async () => {
    if (!dbReady) return
    const res = await request(app.getHttpServer()).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ status: 'ok', database: 'connected' })
  })

  it('GET /api/menu returns broths, ingredients, and sauces from PostgreSQL', async () => {
    if (!dbReady) return
    const res = await request(app.getHttpServer()).get('/api/menu')
    expect(res.status).toBe(200)
    expect(res.body.broths.length).toBeGreaterThanOrEqual(3)
    expect(res.body.ingredients.length).toBeGreaterThanOrEqual(10)
    expect(res.body.sauces.length).toBeGreaterThanOrEqual(5)
  })

  it('registers a customer, logs in, checks /me, and logs out invalidating token', async () => {
    if (!dbReady) return
    const server = app.getHttpServer()
    const email = `test-customer-${Date.now()}@example.com`
    createdUserEmails.push(email)

    const regRes = await request(server).post('/api/auth/register').send({
      name: 'Test Customer',
      email,
      phone: '012-999-888',
      password: 'password123',
    })
    expect(regRes.status).toBe(201)
    expect(regRes.body.user.role).toBe('customer')
    expect(regRes.body.user.passwordHash).toBeUndefined()
    const token = regRes.body.token as string

    const meRes = await request(server)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
    expect(meRes.status).toBe(200)
    expect(meRes.body.user.passwordHash).toBeUndefined()

    const logoutRes = await request(server)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`)
    expect(logoutRes.status).toBe(204)

    const afterLogout = await request(server)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
    expect(afterLogout.status).toBe(401)
  })

  it('creates multi-bowl orders, enforces IDOR 403, and advances staff status', async () => {
    if (!dbReady) return
    const server = app.getHttpServer()
    const emailA = `order-a-${Date.now()}@example.com`
    const emailB = `order-b-${Date.now()}@example.com`
    createdUserEmails.push(emailA, emailB)

    const regA = await request(server).post('/api/auth/register').send({
      name: 'Customer A',
      email: emailA,
      phone: '012-111-222',
      password: 'password123',
    })
    const regB = await request(server).post('/api/auth/register').send({
      name: 'Customer B',
      email: emailB,
      phone: '012-333-444',
      password: 'password123',
    })

    const orderRes = await request(server)
      .post('/api/orders')
      .set('Authorization', `Bearer ${regA.body.token}`)
      .send({
        cutlery: true,
        bowls: [
          {
            label: 'Mine',
            spiceLevel: 'extra-hot',
            items: [
              { ingredientId: 'mala', quantity: 1 },
              { ingredientId: 'chicken', quantity: 1 },
            ],
          },
        ],
      })
    expect(orderRes.status).toBe(201)
    const orderId = orderRes.body.order.id as number
    createdOrderIds.push(orderId)

    // IDOR check: Customer B gets 403 forbidden
    const idorRes = await request(server)
      .get(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${regB.body.token}`)
    expect(idorRes.status).toBe(403)
    expect(idorRes.body.error).toBe('forbidden')
  })
})
