import type { Ingredient, Order, OrderBowl, OrderBowlItem, SpiceLevel, User } from '@prisma/client'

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

export type OrderBowlWithItems = OrderBowl & {
  items: Array<OrderBowlItem & { ingredient: Ingredient }>
}

export type OrderWithBowls = Order & {
  bowls: OrderBowlWithItems[]
}

export function serializeOrderBowl(bowl: OrderBowlWithItems) {
  const bowlAllergens = new Set<string>()
  const items = bowl.items.map((item) => {
    item.ingredient.allergens.forEach((a) => bowlAllergens.add(a))
    return {
      id: item.id,
      bowlId: item.bowlId,
      ingredientId: item.ingredientId,
      name: item.ingredient.name,
      category: item.ingredient.category,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
    }
  })

  return {
    id: bowl.id,
    orderId: bowl.orderId,
    bowlNumber: bowl.bowlNumber,
    label: bowl.label ?? undefined,
    spiceLevel: toApiSpiceLevel(bowl.spiceLevel),
    subtotalPrice: Number(bowl.subtotalPrice),
    allergens: [...bowlAllergens].sort(),
    items,
  }
}

export function serializeOrder(order: OrderWithBowls) {
  const orderAllergens = new Set<string>()
  const bowls = order.bowls.map((bowl) => {
    const serialized = serializeOrderBowl(bowl)
    serialized.allergens.forEach((a) => orderAllergens.add(a))
    return serialized
  })

  return {
    id: order.id,
    customerId: order.customerId,
    status: order.status,
    cutlery: order.cutlery,
    totalPrice: Number(order.totalPrice),
    bowlCount: bowls.length,
    pickupName: order.pickupName,
    pickupEmail: order.pickupEmail,
    pickupPhone: order.pickupPhone,
    declineReason: order.declineReason ?? undefined,
    allergens: [...orderAllergens].sort(),
    bowls,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  }
}
