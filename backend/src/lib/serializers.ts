import type { Ingredient, Order, OrderItem, SpiceLevel, User } from '@prisma/client'

export type ApiSpiceLevel = 'mild' | 'medium' | 'hot' | 'extra-hot'

export function toApiSpiceLevel(level: SpiceLevel): ApiSpiceLevel {
  return level === 'extra_hot' ? 'extra-hot' : level
}

export function toPrismaSpiceLevel(level: ApiSpiceLevel): SpiceLevel {
  return level === 'extra-hot' ? 'extra_hot' : level
}

export function serializeUser(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  }
}

export function serializeIngredient(item: Ingredient) {
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    price: Number(item.price),
    portionGrams: item.portionGrams ?? undefined,
    volumeMl: item.volumeMl ?? undefined,
    portionLabel: item.portionLabel ?? undefined,
    allergens: item.allergens,
    stockQuantity: item.stockQuantity,
    isAvailable: item.isAvailable,
    imageUrl: item.imageUrl ?? undefined,
  }
}

export type OrderWithItems = Order & {
  items: Array<OrderItem & { ingredient: Ingredient }>
}

export function serializeOrder(order: OrderWithItems) {
  const allergenSet = new Set<string>()
  const items = order.items.map((item) => {
    item.ingredient.allergens.forEach((a) => allergenSet.add(a))
    return {
      id: item.id,
      orderId: item.orderId,
      ingredientId: item.ingredientId,
      name: item.ingredient.name,
      category: item.ingredient.category,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
    }
  })

  return {
    id: order.id,
    customerId: order.customerId,
    status: order.status,
    spiceLevel: toApiSpiceLevel(order.spiceLevel),
    cutlery: order.cutlery,
    totalPrice: Number(order.totalPrice),
    pickupName: order.pickupName,
    pickupEmail: order.pickupEmail,
    pickupPhone: order.pickupPhone,
    declineReason: order.declineReason ?? undefined,
    allergens: [...allergenSet].sort(),
    items,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  }
}
