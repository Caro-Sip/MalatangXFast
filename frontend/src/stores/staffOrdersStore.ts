import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { Order, OrderStatus } from '@/types'
import { ApiError, apiRequest } from '@/api/http'

export class StaffOrderConflictError extends Error {
  status = 409

  constructor(message = 'This order was already updated.') {
    super(message)
    this.name = 'StaffOrderConflictError'
  }
}

export const useStaffOrdersStore = defineStore('staffOrders', () => {
  const orders = ref<Order[]>([])
  const lastUpdatedAt = ref<Date | null>(null)
  const isRefreshing = ref(false)
  const refreshError = ref<string | null>(null)
  const busyIds = ref<Record<number, boolean>>({})
  const newOrderIds = ref<number[]>([])

  let hasLoadedOnce = false
  let pollTimer: ReturnType<typeof setInterval> | null = null

  async function fetch(options: { silent?: boolean } = {}) {
    if (!options.silent) isRefreshing.value = true
    refreshError.value = null

    try {
      const knownIds = new Set(orders.value.map((o) => o.id))
      const res = await apiRequest<{ orders: Order[] }>('GET', '/orders')

      if (hasLoadedOnce) {
        const added = res.orders
          .filter((o) => !knownIds.has(o.id) && o.status === 'pending')
          .map((o) => o.id)
        if (added.length) {
          const merged = new Set([...newOrderIds.value, ...added])
          newOrderIds.value = [...merged]
        }
      }

      orders.value = res.orders
      hasLoadedOnce = true
      lastUpdatedAt.value = new Date()
    } catch {
      refreshError.value = "We couldn't refresh the queue."
    } finally {
      isRefreshing.value = false
    }
  }

  function startPolling(intervalMs = 10_000) {
    stopPolling()
    pollTimer = setInterval(() => {
      void fetch({ silent: true })
    }, intervalMs)
  }

  function stopPolling() {
    if (pollTimer !== null) {
      clearInterval(pollTimer)
      pollTimer = null
    }
  }

  function dismissNewOrder(orderId: number) {
    newOrderIds.value = newOrderIds.value.filter((id) => id !== orderId)
  }

  function replaceOrder(updated: Order) {
    const idx = orders.value.findIndex((o) => o.id === updated.id)
    if (idx === -1) orders.value.push(updated)
    else orders.value[idx] = updated
    dismissNewOrder(updated.id)
  }

  async function updateStatus(orderId: number, nextStatus: OrderStatus): Promise<Order> {
    busyIds.value = { ...busyIds.value, [orderId]: true }
    try {
      const res = await apiRequest<{ order: Order }>('PATCH', `/orders/${orderId}/status`, {
        status: nextStatus,
      })
      replaceOrder(res.order)
      return res.order
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 409) {
        throw new StaffOrderConflictError(err.message)
      }
      throw err
    } finally {
      const { [orderId]: _, ...rest } = busyIds.value
      busyIds.value = rest
    }
  }

  async function decline(orderId: number, reason: string): Promise<Order> {
    const trimmed = reason.trim()
    if (!trimmed) {
      throw new Error('A decline reason is required.')
    }

    busyIds.value = { ...busyIds.value, [orderId]: true }
    try {
      const res = await apiRequest<{ order: Order }>('POST', `/orders/${orderId}/decline`, {
        reason: trimmed,
      })
      replaceOrder(res.order)
      return res.order
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 409) {
        throw new StaffOrderConflictError(err.message)
      }
      throw err
    } finally {
      const { [orderId]: _, ...rest } = busyIds.value
      busyIds.value = rest
    }
  }

  return {
    orders,
    lastUpdatedAt,
    isRefreshing,
    refreshError,
    busyIds,
    newOrderIds,
    fetch,
    startPolling,
    stopPolling,
    dismissNewOrder,
    updateStatus,
    decline,
  }
})
