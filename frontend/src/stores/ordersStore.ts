import { ref } from 'vue'
import { defineStore } from 'pinia'
import type {
  CreateOrderPayload,
  Ingredient,
  IngredientCategory,
  Order,
  OrderBowl,
  OrderBowlItem,
} from '@/types'
import { useMenuStore } from './menuStore'

const toCents = (n: number) => Math.round(n * 100) / 100

export class OrderSubmitError extends Error {
  status: number
  code: string
  ingredientName?: string
  orderId?: number

  constructor(
    status: number,
    code: string,
    message: string,
    extra?: { ingredientName?: string; orderId?: number },
  ) {
    super(message)
    this.name = 'OrderSubmitError'
    this.status = status
    this.code = code
    this.ingredientName = extra?.ingredientName
    this.orderId = extra?.orderId
  }
}

export const useOrdersStore = defineStore('orders', () => {
  const menu = useMenuStore()

  const ordersById = ref<Record<number, Order>>({})
  const latestOrderId = ref<number | null>(null)
  let nextOrderId = 1001
  let nextBowlId = 1
  let nextItemId = 1

  function lookupMenuItem(
    ingredientId: string,
  ): { item: Ingredient; category: IngredientCategory } | undefined {
    const broth = menu.getBrothById(ingredientId)
    if (broth) return { item: broth, category: 'broth' }

    const sauce = menu.getSauceById(ingredientId)
    if (sauce) return { item: sauce, category: 'sauce' }

    const ing = menu.getIngredientById(ingredientId)
    if (ing) return { item: ing, category: ing.category ?? 'veg' }

    return undefined
  }

  /**
   * Mocked order submission matching the backend POST /api/orders contract (ADR-0001).
   * Validates menu item availability and builds a complete Order record in memory.
   */
  async function submit(
    payload: CreateOrderPayload,
    pickup: { name: string; email: string; phone: string; customerId?: number | null },
  ): Promise<Order> {
    await new Promise((resolve) => setTimeout(resolve, 400))

    if (!payload.bowls.length) {
      throw new OrderSubmitError(400, 'bowls_required', 'At least one bowl is required.')
    }

    const orderId = nextOrderId++
    const now = new Date().toISOString()
    const orderAllergens = new Set<string>()
    let totalPrice = 0

    const bowls: OrderBowl[] = payload.bowls.map((bowlInput, idx) => {
      const bowlId = nextBowlId++
      const bowlAllergens = new Set<string>()
      let subtotalPrice = 0

      const items: OrderBowlItem[] = bowlInput.items.map((itemInput) => {
        const found = lookupMenuItem(itemInput.ingredientId)
        if (!found) {
          throw new OrderSubmitError(
            400,
            'invalid_ingredient',
            `Unknown ingredient: ${itemInput.ingredientId}`,
          )
        }
        const { item: menuItem, category } = found
        if (!menuItem.isAvailable) {
          throw new OrderSubmitError(
            409,
            'ingredient_unavailable',
            `${menuItem.name} is no longer available.`,
            { ingredientName: menuItem.name },
          )
        }

        menuItem.allergens.forEach((a) => {
          bowlAllergens.add(a)
          orderAllergens.add(a)
        })

        const unitPrice = menuItem.price
        subtotalPrice = toCents(subtotalPrice + unitPrice * itemInput.quantity)

        return {
          id: nextItemId++,
          bowlId,
          ingredientId: menuItem.id,
          name: menuItem.name,
          category,
          quantity: itemInput.quantity,
          unitPrice,
        }
      })

      totalPrice = toCents(totalPrice + subtotalPrice)

      return {
        id: bowlId,
        orderId,
        bowlNumber: idx + 1,
        ...(bowlInput.label?.trim() ? { label: bowlInput.label.trim() } : {}),
        spiceLevel: bowlInput.spiceLevel,
        subtotalPrice,
        allergens: [...bowlAllergens].sort(),
        items,
      }
    })

    const created: Order = {
      id: orderId,
      customerId: pickup.customerId ?? null,
      status: 'pending',
      cutlery: payload.cutlery,
      totalPrice,
      bowlCount: bowls.length,
      pickupName: pickup.name,
      pickupEmail: pickup.email,
      pickupPhone: pickup.phone,
      allergens: [...orderAllergens].sort(),
      bowls,
      createdAt: now,
      updatedAt: now,
    }

    ordersById.value[orderId] = created
    latestOrderId.value = orderId
    return created
  }

  async function fetchOrder(id: number): Promise<Order | null> {
    return ordersById.value[id] ?? null
  }

  async function fetchLatest(): Promise<Order | null> {
    return latestOrderId.value !== null ? (ordersById.value[latestOrderId.value] ?? null) : null
  }

  return {
    ordersById,
    latestOrderId,
    submit,
    fetchOrder,
    fetchLatest,
  }
})
