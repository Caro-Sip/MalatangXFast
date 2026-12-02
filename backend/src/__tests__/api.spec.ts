import 'dotenv/config'
import request from 'supertest'
import { afterAll, describe, expect, it } from 'vitest'
import { createApp } from '../app.js'
import { prisma } from '../lib/prisma.js'

const app = createApp()

describe('MalatangXFast Backend API', () => {
  const createdUserEmails: string[] = []
  const createdOrderIds: number[] = []
  const createdIngredientIds: string[] = []

  afterAll(async () => {
    if (createdOrderIds.length > 0) {
      await prisma.order.deleteMany({ where: { id: { in: createdOrderIds } } })
    }
    if (createdUserEmails.length > 0) {
      await prisma.user.deleteMany({ where: { email: { in: createdUserEmails } } })
    }
    if (createdIngredientIds.length > 0) {
      await prisma.ingredient.deleteMany({ where: { id: { in: createdIngredientIds } } })
    }
    await prisma.$disconnect()
  })

  it('GET /api/health returns 200 and connected status', async () => {
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ status: 'ok', database: 'connected' })
  })

  it('GET /api/menu returns broths, ingredients, and sauces from PostgreSQL', async () => {
    const res = await request(app).get('/api/menu')
    expect(res.status).toBe(200)
    expect(res.body.broths.length).toBeGreaterThanOrEqual(3)
    expect(res.body.ingredients.length).toBeGreaterThanOrEqual(10)
    expect(res.body.sauces.length).toBeGreaterThanOrEqual(5)
    expect(typeof res.body.broths[0].price).toBe('number')
  })

  it('registers a customer, logs in, and rejects invalid credentials with generic message', async () => {
    const email = `test-customer-${Date.now()}@example.com`
    createdUserEmails.push(email)

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Test Customer',
      email,
      phone: '012-999-888',
      password: 'password123',
    })
    expect(regRes.status).toBe(201)
    expect(regRes.body.user.role).toBe('customer')
    expect(regRes.body.token).toBeTruthy()

    // Duplicate email returns 409
    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Test Customer',
      email,
      phone: '012-999-888',
      password: 'password123',
    })
    expect(dupRes.status).toBe(409)
    expect(dupRes.body.error).toBe('email_already_registered')

    // Wrong password returns generic 401
    const badLogin = await request(app).post('/api/auth/login').send({
      email,
      password: 'wrong-password',
    })
    expect(badLogin.status).toBe(401)
    expect(badLogin.body.message).toBe('Email or password is incorrect.')

    // Valid login + /api/auth/me
    const loginRes = await request(app).post('/api/auth/login').send({
      email,
      password: 'password123',
    })
    expect(loginRes.status).toBe(200)
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`)
    expect(meRes.status).toBe(200)
    expect(meRes.body.user.email).toBe(email)
  })

  it('creates a multi-bowl order atomically, enforces unavailable/broth/pending rules, and lets staff advance status', async () => {
    const email = `order-flow-${Date.now()}@example.com`
    createdUserEmails.push(email)

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Order Flow Tester',
      email,
      phone: '012-111-222',
      password: 'password123',
    })
    const customerToken = regRes.body.token as string

    // Empty bowls array is rejected with 400
    const emptyBowlsRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        cutlery: true,
        bowls: [],
      })
    expect(emptyBowlsRes.status).toBe(400)

    // Missing broth in bowl #2 is rejected with 400 broth_required
    const missingBrothRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        cutlery: true,
        bowls: [
          {
            spiceLevel: 'medium',
            items: [{ ingredientId: 'mala', quantity: 1 }],
          },
          {
            spiceLevel: 'mild',
            items: [{ ingredientId: 'chicken', quantity: 1 }],
          },
        ],
      })
    expect(missingBrothRes.status).toBe(400)
    expect(missingBrothRes.body.error).toBe('broth_required')

    // Sold-out ingredient (beef) in any bowl is rejected with 409 ingredient_unavailable
    const soldOutRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        cutlery: true,
        bowls: [
          {
            spiceLevel: 'mild',
            items: [{ ingredientId: 'clear', quantity: 1 }],
          },
          {
            spiceLevel: 'medium',
            items: [
              { ingredientId: 'mala', quantity: 1 },
              { ingredientId: 'beef', quantity: 1 },
            ],
          },
        ],
      })
    expect(soldOutRes.status).toBe(409)
    expect(soldOutRes.body.error).toBe('ingredient_unavailable')

    // Valid multi-bowl order:
    // Bowl 1 ("Mine"): mala (1.25) + chicken (1.00) + 2x bok-choy (0.50) + sesame (0.15) = 2.90
    //   allergens: ['sesame', 'soy', 'wheat']
    // Bowl 2 ("Friend's"): tomato (1.25) + glass-noodles (0.50) + peanut (0.15) = 1.90
    //   allergens: ['peanut']
    // Order total: 4.80, aggregated allergens: ['peanut', 'sesame', 'soy', 'wheat']
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        cutlery: true,
        bowls: [
          {
            label: 'Mine',
            spiceLevel: 'extra-hot',
            items: [
              { ingredientId: 'mala', quantity: 1 },
              { ingredientId: 'chicken', quantity: 1 },
              { ingredientId: 'bok-choy', quantity: 2 },
              { ingredientId: 'sesame', quantity: 1 },
            ],
          },
          {
            label: "Friend's",
            spiceLevel: 'mild',
            items: [
              { ingredientId: 'tomato', quantity: 1 },
              { ingredientId: 'glass-noodles', quantity: 1 },
              { ingredientId: 'peanut', quantity: 1 },
            ],
          },
        ],
      })
    expect(orderRes.status).toBe(201)
    expect(orderRes.body.order.totalPrice).toBe(4.8)
    expect(orderRes.body.order.bowlCount).toBe(2)
    expect(orderRes.body.order.allergens).toEqual(['peanut', 'sesame', 'soy', 'wheat'])
    expect(orderRes.body.order.bowls).toHaveLength(2)

    expect(orderRes.body.order.bowls[0].bowlNumber).toBe(1)
    expect(orderRes.body.order.bowls[0].label).toBe('Mine')
    expect(orderRes.body.order.bowls[0].spiceLevel).toBe('extra-hot')
    expect(orderRes.body.order.bowls[0].subtotalPrice).toBe(2.9)
    expect(orderRes.body.order.bowls[0].allergens).toEqual(['sesame', 'soy', 'wheat'])

    expect(orderRes.body.order.bowls[1].bowlNumber).toBe(2)
    expect(orderRes.body.order.bowls[1].label).toBe("Friend's")
    expect(orderRes.body.order.bowls[1].spiceLevel).toBe('mild')
    expect(orderRes.body.order.bowls[1].subtotalPrice).toBe(1.9)
    expect(orderRes.body.order.bowls[1].allergens).toEqual(['peanut'])

    const orderId = orderRes.body.order.id as number
    createdOrderIds.push(orderId)

    // GET /api/orders/latest returns the multi-bowl order with bowls ordered by bowlNumber
    const latestRes = await request(app)
      .get('/api/orders/latest')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(latestRes.status).toBe(200)
    expect(latestRes.body.order.id).toBe(orderId)
    expect(latestRes.body.order.bowlCount).toBe(2)

    // Second pending order is rejected with 409 order_already_pending
    const secondPending = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        cutlery: false,
        bowls: [
          {
            spiceLevel: 'mild',
            items: [{ ingredientId: 'clear', quantity: 1 }],
          },
        ],
      })
    expect(secondPending.status).toBe(409)
    expect(secondPending.body.error).toBe('order_already_pending')

    // Customer cannot access staff queue
    const forbiddenQueue = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
    expect(forbiddenQueue.status).toBe(403)

    // Staff logs in and advances order: pending -> accepted -> preparing -> ready -> collected
    const staffLogin = await request(app).post('/api/auth/login').send({
      email: 'staff@malatangxfast.com',
      password: 'password123',
    })
    expect(staffLogin.status).toBe(200)
    const staffToken = staffLogin.body.token as string

    // Invalid transition pending -> ready is rejected with 409
    const invalidStep = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ status: 'ready' })
    expect(invalidStep.status).toBe(409)

    for (const nextStatus of ['accepted', 'preparing', 'ready', 'collected']) {
      const stepRes = await request(app)
        .patch(`/api/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${staffToken}`)
        .send({ status: nextStatus })
      expect(stepRes.status).toBe(200)
      expect(stepRes.body.order.status).toBe(nextStatus)
    }
  })

  it('allows admin inventory CRUD and user management while blocking self-delete', async () => {
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@malatangxfast.com',
      password: 'password123',
    })
    expect(adminLogin.status).toBe(200)
    const adminToken = adminLogin.body.token as string
    const adminId = adminLogin.body.user.id as number

    // Admin cannot delete self
    const selfDelete = await request(app)
      .delete(`/api/users/${adminId}`)
      .set('Authorization', `Bearer ${adminToken}`)
    expect(selfDelete.status).toBe(409)
    expect(selfDelete.body.error).toBe('cannot_delete_self')

    // Admin creates and toggles an ingredient
    const slug = `lotus-root-${Date.now()}`
    createdIngredientIds.push(slug)
    const createIng = await request(app)
      .post('/api/ingredients')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        id: slug,
        name: 'Lotus Root',
        category: 'veg',
        price: 0.35,
        portionGrams: 60,
        portionLabel: '60 g',
        allergens: [],
        stockQuantity: 25,
      })
    expect(createIng.status).toBe(201)
    expect(createIng.body.ingredient.isAvailable).toBe(true)

    const toggleIng = await request(app)
      .patch(`/api/ingredients/${slug}/availability`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isAvailable: false })
    expect(toggleIng.status).toBe(200)
    expect(toggleIng.body.ingredient.isAvailable).toBe(false)
  })
})
