import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { Order, OrderStatus } from '@/types'
import { useOrdersStore } from './ordersStore'

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['accepted', 'declined'],
  accepted: ['preparing'],
  preparing: ['ready'],
  ready: ['collected'],
  collected: [],
  declined: [],
}

export class StaffOrderConflictError extends Error {
  status = 409

  constructor(message = 'This order was already updated.') {
    super(message)
    this.name = 'StaffOrderConflictError'
  }
}

function minutesAgoIso(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString()
}

function createSeedOrders(): Order[] {
  return [
    {
      id: 1041,
      customerId: 10,
      status: 'collected',
      cutlery: false,
      totalPrice: 1.65,
      bowlCount: 1,
      pickupName: 'Lina Pov',
      pickupEmail: 'lina@example.com',
      pickupPhone: '012-401-100',
      allergens: ['wheat'],
      createdAt: minutesAgoIso(35),
      updatedAt: minutesAgoIso(20),
      bowls: [
        {
          id: 901,
          orderId: 1041,
          bowlNumber: 1,
          spiceLevel: 'mild',
          subtotalPrice: 1.65,
          allergens: ['wheat'],
          items: [
            { id: 9001, bowlId: 901, ingredientId: 'clear', name: 'Clear', category: 'broth', quantity: 1, unitPrice: 1.0 },
            { id: 9002, bowlId: 901, ingredientId: 'wheat-noodles', name: 'Wheat noodles', category: 'noodle', quantity: 1, unitPrice: 0.5 },
            { id: 9003, bowlId: 901, ingredientId: 'scallions', name: 'Scallions', category: 'veg', quantity: 1, unitPrice: 0.15 },
          ],
        },
      ],
    },
    {
      id: 1042,
      customerId: 11,
      status: 'ready',
      cutlery: true,
      totalPrice: 5.15,
      bowlCount: 2,
      pickupName: 'Alex Morgan',
      pickupEmail: 'alex@example.com',
      pickupPhone: '012-555-0142',
      allergens: ['soy', 'wheat'],
      createdAt: minutesAgoIso(14),
      updatedAt: minutesAgoIso(3),
      bowls: [
        {
          id: 902,
          orderId: 1042,
          bowlNumber: 1,
          label: 'Alex',
          spiceLevel: 'medium',
          subtotalPrice: 3.0,
          allergens: ['soy', 'wheat'],
          items: [
            { id: 9004, bowlId: 902, ingredientId: 'mala', name: 'Mala', category: 'broth', quantity: 1, unitPrice: 1.25 },
            { id: 9005, bowlId: 902, ingredientId: 'chicken', name: 'Chicken', category: 'meat', quantity: 1, unitPrice: 1.0 },
            { id: 9006, bowlId: 902, ingredientId: 'wheat-noodles', name: 'Wheat noodles', category: 'noodle', quantity: 1, unitPrice: 0.5 },
            { id: 9007, bowlId: 902, ingredientId: 'bok-choy', name: 'Bok choy', category: 'veg', quantity: 1, unitPrice: 0.25 },
          ],
        },
        {
          id: 903,
          orderId: 1042,
          bowlNumber: 2,
          label: 'Sam',
          spiceLevel: 'mild',
          subtotalPrice: 2.15,
          allergens: ['soy'],
          items: [
            { id: 9008, bowlId: 903, ingredientId: 'tomato', name: 'Tomato', category: 'broth', quantity: 1, unitPrice: 1.25 },
            { id: 9009, bowlId: 903, ingredientId: 'glass-noodles', name: 'Glass noodles', category: 'noodle', quantity: 1, unitPrice: 0.5 },
            { id: 9010, bowlId: 903, ingredientId: 'tofu', name: 'Tofu', category: 'veg', quantity: 1, unitPrice: 0.4 },
            { id: 9011, bowlId: 903, ingredientId: 'garlic', name: 'Garlic', category: 'sauce', quantity: 1, unitPrice: 0.0 },
          ],
        },
      ],
    },
    {
      id: 1043,
      customerId: 12,
      status: 'preparing',
      cutlery: false,
      totalPrice: 2.75,
      bowlCount: 1,
      pickupName: 'Priya Shah',
      pickupEmail: 'priya@example.com',
      pickupPhone: '017-555-0143',
      allergens: ['soy', 'wheat'],
      createdAt: minutesAgoIso(11),
      updatedAt: minutesAgoIso(5),
      bowls: [
        {
          id: 904,
          orderId: 1043,
          bowlNumber: 1,
          spiceLevel: 'extra-hot',
          subtotalPrice: 2.75,
          allergens: ['soy', 'wheat'],
          items: [
            { id: 9012, bowlId: 904, ingredientId: 'mala', name: 'Mala', category: 'broth', quantity: 1, unitPrice: 1.25 },
            { id: 9013, bowlId: 904, ingredientId: 'chicken', name: 'Chicken', category: 'meat', quantity: 1, unitPrice: 1.0 },
            { id: 9014, bowlId: 904, ingredientId: 'mushrooms', name: 'Mushrooms', category: 'veg', quantity: 1, unitPrice: 0.4 },
            { id: 9015, bowlId: 904, ingredientId: 'chili-oil', name: 'Chili oil', category: 'sauce', quantity: 1, unitPrice: 0.1 },
          ],
        },
      ],
    },
    {
      id: 1044,
      customerId: 13,
      status: 'accepted',
      cutlery: true,
      totalPrice: 2.6,
      bowlCount: 1,
      pickupName: 'Sofia Lee',
      pickupEmail: 'sofia@example.com',
      pickupPhone: '012-555-0145',
      allergens: ['fish', 'sesame', 'soy'],
      createdAt: minutesAgoIso(4),
      updatedAt: minutesAgoIso(2),
      bowls: [
        {
          id: 905,
          orderId: 1044,
          bowlNumber: 1,
          spiceLevel: 'medium',
          subtotalPrice: 2.6,
          allergens: ['fish', 'sesame', 'soy'],
          items: [
            { id: 9016, bowlId: 905, ingredientId: 'clear', name: 'Clear', category: 'broth', quantity: 1, unitPrice: 1.0 },
            { id: 9017, bowlId: 905, ingredientId: 'fish-balls', name: 'Fish balls', category: 'meat', quantity: 2, unitPrice: 0.6 },
            { id: 9018, bowlId: 905, ingredientId: 'cabbage', name: 'Cabbage', category: 'veg', quantity: 1, unitPrice: 0.25 },
            { id: 9019, bowlId: 905, ingredientId: 'sesame', name: 'Sesame sauce', category: 'sauce', quantity: 1, unitPrice: 0.15 },
          ],
        },
      ],
    },
    {
      id: 1045,
      customerId: 3,
      status: 'pending',
      cutlery: true,
      totalPrice: 4.8,
      bowlCount: 2,
      pickupName: 'Sokha Chan',
      pickupEmail: 'sokha@example.com',
      pickupPhone: '012-345-678',
      allergens: ['peanut', 'sesame', 'soy', 'wheat'],
      createdAt: minutesAgoIso(2),
      updatedAt: minutesAgoIso(2),
      bowls: [
        {
          id: 906,
          orderId: 1045,
          bowlNumber: 1,
          label: "Sokha's spicy",
          spiceLevel: 'hot',
          subtotalPrice: 2.9,
          allergens: ['sesame', 'soy', 'wheat'],
          items: [
            { id: 9020, bowlId: 906, ingredientId: 'mala', name: 'Mala', category: 'broth', quantity: 1, unitPrice: 1.25 },
            { id: 9021, bowlId: 906, ingredientId: 'chicken', name: 'Chicken', category: 'meat', quantity: 1, unitPrice: 1.0 },
            { id: 9022, bowlId: 906, ingredientId: 'bok-choy', name: 'Bok choy', category: 'veg', quantity: 2, unitPrice: 0.25 },
            { id: 9023, bowlId: 906, ingredientId: 'sesame', name: 'Sesame sauce', category: 'sauce', quantity: 1, unitPrice: 0.15 },
          ],
        },
        {
          id: 907,
          orderId: 1045,
          bowlNumber: 2,
          label: "Dara's mild",
          spiceLevel: 'mild',
          subtotalPrice: 1.9,
          allergens: ['peanut'],
          items: [
            { id: 9024, bowlId: 907, ingredientId: 'tomato', name: 'Tomato', category: 'broth', quantity: 1, unitPrice: 1.25 },
            { id: 9025, bowlId: 907, ingredientId: 'glass-noodles', name: 'Glass noodles', category: 'noodle', quantity: 1, unitPrice: 0.5 },
            { id: 9026, bowlId: 907, ingredientId: 'peanut', name: 'Peanut sauce', category: 'sauce', quantity: 1, unitPrice: 0.15 },
          ],
        },
      ],
    },
    {
      id: 1046,
      customerId: 4,
      status: 'pending',
      cutlery: false,
      totalPrice: 2.1,
      bowlCount: 1,
      pickupName: 'Dara Kem',
      pickupEmail: 'dara@example.com',
      pickupPhone: '017-987-654',
      allergens: ['shellfish', 'soy', 'wheat'],
      createdAt: minutesAgoIso(1),
      updatedAt: minutesAgoIso(1),
      bowls: [
        {
          id: 908,
          orderId: 1046,
          bowlNumber: 1,
          spiceLevel: 'medium',
          subtotalPrice: 2.1,
          allergens: ['shellfish', 'soy', 'wheat'],
          items: [
            { id: 9027, bowlId: 908, ingredientId: 'tomato', name: 'Tomato', category: 'broth', quantity: 1, unitPrice: 1.25 },
            { id: 9028, bowlId: 908, ingredientId: 'tofu', name: 'Tofu', category: 'veg', quantity: 1, unitPrice: 0.4 },
            { id: 9029, bowlId: 908, ingredientId: 'corn', name: 'Corn', category: 'veg', quantity: 1, unitPrice: 0.3 },
            { id: 9030, bowlId: 908, ingredientId: 'oyster', name: 'Oyster sauce', category: 'sauce', quantity: 1, unitPrice: 0.15 },
          ],
        },
      ],
    },
  ]
}

export const useStaffOrdersStore = defineStore('staffOrders', () => {
  const ordersStore = useOrdersStore()

  const orders = ref<Order[]>(createSeedOrders())
  const lastUpdatedAt = ref<Date | null>(new Date())
  const isRefreshing = ref(false)
  const refreshError = ref<string | null>(null)
  const busyIds = ref<Record<number, boolean>>({})
  const newOrderIds = ref<number[]>([])

  let pollTimer: ReturnType<typeof setInterval> | null = null

  async function fetch(options: { silent?: boolean } = {}) {
    if (!options.silent) isRefreshing.value = true
    refreshError.value = null

    try {
      const knownIds = new Set(orders.value.map((o) => o.id))
      const added: number[] = []

      for (const customerOrder of Object.values(ordersStore.ordersById)) {
        if (!knownIds.has(customerOrder.id)) {
          orders.value.push({ ...customerOrder })
          knownIds.add(customerOrder.id)
          if (customerOrder.status === 'pending') {
            added.push(customerOrder.id)
          }
        }
      }

      if (added.length) {
        const currentNew = new Set(newOrderIds.value)
        added.forEach((id) => currentNew.add(id))
        newOrderIds.value = [...currentNew]
      }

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

  function syncCustomerOrder(updated: Order) {
    if (ordersStore.ordersById[updated.id]) {
      ordersStore.ordersById[updated.id] = updated
    }
  }

  async function updateStatus(orderId: number, nextStatus: OrderStatus): Promise<Order> {
    busyIds.value = { ...busyIds.value, [orderId]: true }
    try {
      const idx = orders.value.findIndex((o) => o.id === orderId)
      if (idx === -1) {
        throw new StaffOrderConflictError('Order not found.')
      }
      const existing = orders.value[idx]!
      if (!ALLOWED_TRANSITIONS[existing.status].includes(nextStatus)) {
        throw new StaffOrderConflictError('This order was already updated.')
      }

      const updated: Order = {
        ...existing,
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      }
      orders.value[idx] = updated
      syncCustomerOrder(updated)
      dismissNewOrder(orderId)
      return updated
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
      const idx = orders.value.findIndex((o) => o.id === orderId)
      if (idx === -1) {
        throw new StaffOrderConflictError('Order not found.')
      }
      const existing = orders.value[idx]!
      if (existing.status !== 'pending') {
        throw new StaffOrderConflictError('This order was already updated.')
      }

      const updated: Order = {
        ...existing,
        status: 'declined',
        declineReason: trimmed,
        updatedAt: new Date().toISOString(),
      }
      orders.value[idx] = updated
      syncCustomerOrder(updated)
      dismissNewOrder(orderId)
      return updated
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
