import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { CreateOrderPayload, Order } from '@/types'
import { ApiError, apiRequest } from '@/api/http'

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
  const ordersById = ref<Record<number, Order>>({})
  const latestOrderId = ref<number | null>(null)

  async function submit(
    payload: CreateOrderPayload,
    _pickup?: { name: string; email: string; phone: string; customerId?: number | null },
  ): Promise<Order> {
    try {
      const res = await apiRequest<{ order: Order }>('POST', '/orders', payload)
      ordersById.value[res.order.id] = res.order
      latestOrderId.value = res.order.id
      return res.order
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        const ingredientName =
          typeof err.details?.ingredientName === 'string'
            ? err.details.ingredientName
            : undefined
        const orderId =
          typeof err.details?.orderId === 'number' ? err.details.orderId : undefined
        throw new OrderSubmitError(err.status, err.code, err.message, {
          ingredientName,
          orderId,
        })
      }
      throw err
    }
  }

  async function fetchOrder(id: number): Promise<Order | null> {
    try {
      const res = await apiRequest<{ order: Order }>('GET', `/orders/${id}`)
      ordersById.value[res.order.id] = res.order
      return res.order
    } catch (err: unknown) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 403)) {
        return null
      }
      throw err
    }
  }

  async function fetchLatest(): Promise<Order | null> {
    try {
      const res = await apiRequest<{ order: Order }>('GET', '/orders/latest')
      ordersById.value[res.order.id] = res.order
      latestOrderId.value = res.order.id
      return res.order
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 404) {
        return null
      }
      throw err
    }
  }

  return {
    ordersById,
    latestOrderId,
    submit,
    fetchOrder,
    fetchLatest,
  }
})
