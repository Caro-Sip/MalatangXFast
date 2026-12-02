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
  bowls: {
    orderBy: { bowlNumber: 'asc' as const },
    include: {
      items: {
        include: { ingredient: true },
        orderBy: { id: 'asc' as const },
      },
    },
  },
}

export interface CreateOrderBowlItemInput {
  ingredientId: string
  quantity: number
}

export interface CreateOrderBowlInput {
  label?: string
  spiceLevel: ApiSpiceLevel
  items: CreateOrderBowlItemInput[]
}

export interface CreateOrderInput {
  cutlery: boolean
  bowls: CreateOrderBowlInput[]
}

const toCents = (n: number) => Math.round(n * 100) / 100

/**
 * Creates a pickup order with one or more OrderBowl rows (and their OrderBowlItem rows)
 * atomically inside a Prisma transaction.
 * Validates:
 * - At least one bowl is provided
 * - Customer exists and has no existing pending order (409 order_already_pending)
 * - Every ingredient exists and is available (409 ingredient_unavailable)
 * - Every bowl has exactly one broth (quantity 1) (400 broth_required)
 * - Server recomputes each bowl's subtotalPrice and the order's totalPrice from current Ingredient prices
 *   and snapshots unitPrice per OrderBowlItem
 */
export async function createOrder(customerId: number, input: CreateOrderInput) {
  if (input.bowls.length === 0) {
    throw new AppError(400, 'bowls_required', 'At least one bowl is required per order.')
  }

  // Combine duplicate ingredientIds within each bowl and collect all referenced ingredientIds
  const allIngredientIdsSet = new Set<string>()
  const normalizedBowls = input.bowls.map((bowl, index) => {
    const quantityById = new Map<string, number>()
    for (const item of bowl.items) {
      const prev = quantityById.get(item.ingredientId) ?? 0
      quantityById.set(item.ingredientId, prev + item.quantity)
      allIngredientIdsSet.add(item.ingredientId)
    }
    return {
      bowlNumber: index + 1,
      label: bowl.label?.trim() || null,
      spiceLevel: bowl.spiceLevel,
      quantityById,
    }
  })

  const allIngredientIds = [...allIngredientIdsSet]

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
      where: { id: { in: allIngredientIds } },
    })

    if (dbIngredients.length !== allIngredientIds.length) {
      const foundIds = new Set(dbIngredients.map((i) => i.id))
      const missing = allIngredientIds.filter((id) => !foundIds.has(id))
      throw new AppError(400, 'invalid_ingredient', `Unknown ingredient(s): ${missing.join(', ')}`)
    }

    const unavailable = dbIngredients.find((i) => !i.isAvailable)
    if (unavailable) {
      throw new AppError(
        409,
        'ingredient_unavailable',
        `${unavailable.name} is no longer available. Go back and change your order.`,
        { ingredientId: unavailable.id, ingredientName: unavailable.name },
      )
    }

    const ingredientById = new Map(dbIngredients.map((i) => [i.id, i]))

    let totalPrice = 0
    const bowlsCreateData = normalizedBowls.map((bowl) => {
      const bowlIngredientIds = [...bowl.quantityById.keys()]
      const broths = bowlIngredientIds
        .map((id) => ingredientById.get(id)!)
        .filter((ing) => ing.category === 'broth')

      if (broths.length !== 1 || (bowl.quantityById.get(broths[0]!.id) ?? 0) !== 1) {
        throw new AppError(
          400,
          'broth_required',
          `Bowl #${bowl.bowlNumber} must include exactly one broth (quantity 1).`,
          { bowlNumber: bowl.bowlNumber },
        )
      }

      let subtotalPrice = 0
      const itemsData = bowlIngredientIds.map((id) => {
        const ing = ingredientById.get(id)!
        const quantity = bowl.quantityById.get(id)!
        const unitPrice = Number(ing.price)
        subtotalPrice = toCents(subtotalPrice + unitPrice * quantity)
        return {
          ingredientId: ing.id,
          quantity,
          unitPrice,
        }
      })

      totalPrice = toCents(totalPrice + subtotalPrice)

      return {
        bowlNumber: bowl.bowlNumber,
        label: bowl.label,
        spiceLevel: toPrismaSpiceLevel(bowl.spiceLevel),
        subtotalPrice,
        items: {
          create: itemsData,
        },
      }
    })

    return tx.order.create({
      data: {
        customerId: customer.id,
        status: 'pending',
        cutlery: input.cutlery,
        totalPrice,
        pickupName: customer.name,
        pickupEmail: customer.email,
        pickupPhone: customer.phone,
        bowls: {
          create: bowlsCreateData,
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
