import type { OrderStatus, UserRole } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { AppError } from '../lib/errors.js'
import {
  type ApiSpiceLevel,
  serializeOrder,
  toPrismaSpiceLevel,
} from '../lib/serializers.js'

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['accepted', 'declined'],
  accepted: ['preparing'],
  preparing: ['ready'],
  ready: ['collected'],
  collected: [],
  declined: [],
}

const orderInclude = {
  items: {
    include: { ingredient: true },
    orderBy: { id: 'asc' as const },
  },
}

export interface CreateOrderItemInput {
  ingredientId: string
  quantity: number
}

export interface CreateOrderInput {
  spiceLevel: ApiSpiceLevel
  cutlery: boolean
  items: CreateOrderItemInput[]
}

const toCents = (n: number) => Math.round(n * 100) / 100

/**
 * Creates a pickup order and its OrderItem rows atomically inside a Prisma transaction.
 * Validates:
 * - Customer exists and has no existing pending order (409 order_already_pending)
 * - Every ingredient exists, exactly one broth is chosen (quantity 1), and all are available (409 ingredient_unavailable)
 * - Server recomputes totalPrice from current Ingredient prices and snapshots unitPrice per OrderItem
 */
export async function createOrder(customerId: number, input: CreateOrderInput) {
  // Combine duplicate ingredientIds if sent
  const quantityById = new Map<string, number>()
  for (const item of input.items) {
    const prev = quantityById.get(item.ingredientId) ?? 0
    quantityById.set(item.ingredientId, prev + item.quantity)
  }

  const ingredientIds = [...quantityById.keys()]

  const createdOrder = await prisma.$transaction(async (tx) => {
    const customer = await tx.user.findUnique({ where: { id: customerId } })
    if (!customer) {
      throw new AppError(401, 'unauthorized', 'Customer account not found.')
    }

    const pendingOrder = await tx.order.findFirst({
      where: { customerId, status: 'pending' },
      select: { id: true },
    })
    if (pendingOrder) {
      throw new AppError(
        409,
        'order_already_pending',
        'You already have an order waiting for staff.',
        { orderId: pendingOrder.id },
      )
    }

    const dbIngredients = await tx.ingredient.findMany({
      where: { id: { in: ingredientIds } },
    })

    if (dbIngredients.length !== ingredientIds.length) {
      const foundIds = new Set(dbIngredients.map((i) => i.id))
      const missing = ingredientIds.filter((id) => !foundIds.has(id))
      throw new AppError(400, 'invalid_ingredient', `Unknown ingredient(s): ${missing.join(', ')}`)
    }

    const unavailable = dbIngredients.find((i) => !i.isAvailable)
    if (unavailable) {
      throw new AppError(
        409,
        'ingredient_unavailable',
        `${unavailable.name} is no longer available. Go back and change your bowl.`,
        { ingredientId: unavailable.id, ingredientName: unavailable.name },
      )
    }

    const broths = dbIngredients.filter((i) => i.category === 'broth')
    if (broths.length !== 1 || (quantityById.get(broths[0]!.id) ?? 0) !== 1) {
      throw new AppError(400, 'broth_required', 'Exactly one broth (quantity 1) is required per bowl.')
    }

    let totalPrice = 0
    const orderItemsData = dbIngredients.map((ing) => {
      const quantity = quantityById.get(ing.id)!
      const unitPrice = Number(ing.price)
      totalPrice = toCents(totalPrice + unitPrice * quantity)
      return {
        ingredientId: ing.id,
        quantity,
        unitPrice,
      }
    })

    return tx.order.create({
      data: {
        customerId: customer.id,
        status: 'pending',
        spiceLevel: toPrismaSpiceLevel(input.spiceLevel),
        cutlery: input.cutlery,
        totalPrice,
        pickupName: customer.name,
        pickupEmail: customer.email,
        pickupPhone: customer.phone,
        items: {
          create: orderItemsData,
        },
      },
      include: orderInclude,
    })
  })

  return serializeOrder(createdOrder)
}

export async function getLatestOrderForCustomer(customerId: number) {
  const order = await prisma.order.findFirst({
    where: { customerId },
    orderBy: { createdAt: 'desc' },
    include: orderInclude,
  })
  if (!order) {
    throw new AppError(404, 'order_not_found', 'No orders found for this account.')
  }
  return serializeOrder(order)
}

export async function getOrderById(
  orderId: number,
  requester: { userId: number; role: UserRole },
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: orderInclude,
  })
  if (!order) {
    throw new AppError(404, 'order_not_found', 'Order not found.')
  }

  // Customers can only inspect their own orders; return 404 to avoid leaking other order IDs
  if (requester.role === 'customer' && order.customerId !== requester.userId) {
    throw new AppError(404, 'order_not_found', 'Order not found.')
  }

  return serializeOrder(order)
}

export async function listOrders(filters: { status?: OrderStatus; search?: string }) {
  const searchTrimmed = filters.search?.trim()
  const numericSearch = searchTrimmed && /^\d+$/.test(searchTrimmed) ? Number(searchTrimmed) : null

  const orders = await prisma.order.findMany({
    where: {
      ...(filters.status ? { status: filters.status } : {}),
      ...(searchTrimmed
        ? {
            OR: [
              ...(numericSearch !== null ? [{ id: numericSearch }] : []),
              { pickupName: { contains: searchTrimmed, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: 'asc' },
    include: orderInclude,
  })

  return orders.map(serializeOrder)
}

export async function updateOrderStatus(orderId: number, nextStatus: OrderStatus) {
  if (nextStatus === 'declined') {
    throw new AppError(
      400,
      'use_decline_endpoint',
      'Use POST /api/orders/:id/decline with a reason to decline an order.',
    )
  }

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({ where: { id: orderId } })
    if (!existing) {
      throw new AppError(404, 'order_not_found', 'Order not found.')
    }

    const allowed = ALLOWED_TRANSITIONS[existing.status]
    if (!allowed.includes(nextStatus)) {
      throw new AppError(
        409,
        'invalid_status_transition',
        `Cannot transition order from "${existing.status}" to "${nextStatus}".`,
      )
    }

    return tx.order.update({
      where: { id: orderId },
      data: { status: nextStatus },
      include: orderInclude,
    })
  })

  return serializeOrder(updated)
}

export async function declineOrder(orderId: number, reason: string) {
  const trimmedReason = reason.trim()
  if (!trimmedReason) {
    throw new AppError(400, 'reason_required', 'A decline reason is required.')
  }

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({ where: { id: orderId } })
    if (!existing) {
      throw new AppError(404, 'order_not_found', 'Order not found.')
    }

    if (existing.status !== 'pending') {
      throw new AppError(
        409,
        'invalid_status_transition',
        `Only pending orders can be declined (current status: "${existing.status}").`,
      )
    }

    return tx.order.update({
      where: { id: orderId },
      data: {
        status: 'declined',
        declineReason: trimmedReason,
      },
      include: orderInclude,
    })
  })

  return serializeOrder(updated)
}
