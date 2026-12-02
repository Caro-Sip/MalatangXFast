import { Router } from 'express'
import { z } from 'zod'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { AppError } from '../lib/errors.js'
import {
  createOrder,
  declineOrder,
  getLatestOrderForCustomer,
  getOrderById,
  listOrders,
  updateOrderStatus,
} from '../services/orderService.js'

const router = Router()

const statusSchema = z.enum([
  'pending',
  'accepted',
  'preparing',
  'ready',
  'collected',
  'declined',
])

const createOrderBowlSchema = z.object({
  label: z.string().trim().min(1).max(60).optional(),
  spiceLevel: z.enum(['mild', 'medium', 'hot', 'extra-hot']).default('medium'),
  items: z
    .array(
      z.object({
        ingredientId: z.string().trim().min(1),
        quantity: z.number().int().min(1).max(5),
      }),
    )
    .min(1, 'At least one item (broth) is required per bowl'),
})

const createOrderSchema = z.object({
  cutlery: z.boolean().default(false),
  bowls: z
    .array(createOrderBowlSchema)
    .min(1, 'At least one bowl is required')
    .max(10, 'Maximum 10 bowls per order'),
})

const updateStatusSchema = z.object({
  status: statusSchema,
})

const declineSchema = z.object({
  reason: z.string().trim().min(1, 'Decline reason is required').max(500),
})

function parseIdParam(raw: unknown): number {
  const num = Number(raw)
  if (!Number.isInteger(num) || num <= 0) {
    throw new AppError(400, 'invalid_id', 'Invalid order ID.')
  }
  return num
}

router.post('/', requireAuth, requireRole('customer'), async (req, res) => {
  const payload = createOrderSchema.parse(req.body)
  const order = await createOrder(req.user!.userId, payload)
  res.status(201).json({ order })
})

router.get('/latest', requireAuth, requireRole('customer'), async (req, res) => {
  const order = await getLatestOrderForCustomer(req.user!.userId)
  res.status(200).json({ order })
})

router.get('/', requireAuth, requireRole('staff', 'admin'), async (req, res) => {
  const status = req.query.status ? statusSchema.parse(req.query.status) : undefined
  const search = typeof req.query.search === 'string' ? req.query.search : undefined
  const orders = await listOrders({ status, search })
  res.status(200).json({ orders })
})

router.get('/:id', requireAuth, async (req, res) => {
  const orderId = parseIdParam(req.params.id)
  const order = await getOrderById(orderId, req.user!)
  res.status(200).json({ order })
})

router.patch('/:id/status', requireAuth, requireRole('staff', 'admin'), async (req, res) => {
  const orderId = parseIdParam(req.params.id)
  const { status } = updateStatusSchema.parse(req.body)
  const order = await updateOrderStatus(orderId, status)
  res.status(200).json({ order })
})

router.post('/:id/decline', requireAuth, requireRole('staff', 'admin'), async (req, res) => {
  const orderId = parseIdParam(req.params.id)
  const { reason } = declineSchema.parse(req.body)
  const order = await declineOrder(orderId, reason)
  res.status(200).json({ order })
})

export default router
