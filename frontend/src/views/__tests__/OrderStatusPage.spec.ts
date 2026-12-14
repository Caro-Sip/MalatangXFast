import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Order } from '@/types'
import { broths, ingredients, sauces } from '@/test/fixtures/menu'
import { useAuthStore } from '@/stores/auth'
import { useMenuStore } from '@/stores/menuStore'
import { useOrderDraftStore } from '@/stores/orderDraftStore'
import { useOrdersStore } from '@/stores/ordersStore'
import OrderStatusPage from '../OrderStatusPage.vue'

function makeMultiBowlOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 1048,
    customerId: 1,
    status: 'pending',
    cutlery: false,
    totalPrice: 4.8,
    bowlCount: 2,
    pickupName: 'Sokha Chan',
    pickupEmail: 'sokha@example.com',
    pickupPhone: '012-345-678',
    allergens: ['peanut', 'sesame', 'soy', 'wheat'],
    bowls: [
      {
        id: 1,
        orderId: 1048,
        bowlNumber: 1,
        label: 'Mine',
        spiceLevel: 'extra-hot',
        subtotalPrice: 2.9,
        allergens: ['sesame', 'soy', 'wheat'],
        items: [
          {
            id: 1,
            bowlId: 1,
            ingredientId: 'mala',
            name: 'Mala',
            category: 'broth',
            quantity: 1,
            unitPrice: 1.25,
          },
          {
            id: 2,
            bowlId: 1,
            ingredientId: 'chicken',
            name: 'Chicken',
            category: 'meat',
            quantity: 1,
            unitPrice: 1.0,
          },
          {
            id: 3,
            bowlId: 1,
            ingredientId: 'bok-choy',
            name: 'Bok choy',
            category: 'veg',
            quantity: 2,
            unitPrice: 0.25,
          },
          {
            id: 4,
            bowlId: 1,
            ingredientId: 'sesame',
            name: 'Sesame sauce',
            category: 'sauce',
            quantity: 1,
            unitPrice: 0.15,
          },
        ],
      },
      {
        id: 2,
        orderId: 1048,
        bowlNumber: 2,
        label: "Friend's",
        spiceLevel: 'mild',
        subtotalPrice: 1.9,
        allergens: ['peanut'],
        items: [
          {
            id: 5,
            bowlId: 2,
            ingredientId: 'tomato',
            name: 'Tomato',
            category: 'broth',
            quantity: 1,
            unitPrice: 1.25,
          },
          {
            id: 6,
            bowlId: 2,
            ingredientId: 'glass-noodles',
            name: 'Glass noodles',
            category: 'noodle',
            quantity: 1,
            unitPrice: 0.5,
          },
          {
            id: 7,
            bowlId: 2,
            ingredientId: 'peanut',
            name: 'Peanut sauce',
            category: 'sauce',
            quantity: 1,
            unitPrice: 0.15,
          },
        ],
      },
    ],
    createdAt: '2026-12-14T12:18:00.000Z',
    updatedAt: '2026-12-14T12:18:00.000Z',
    ...overrides,
  }
}

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: { template: '<div>Home</div>' } },
      { path: '/login', name: 'login', component: { template: '<div>Login</div>' } },
      { path: '/signup', name: 'signup', component: { template: '<div>SignUp</div>' } },
      { path: '/build', name: 'build', component: { template: '<div>Build</div>' } },
      { path: '/orders/:id', name: 'order-status', component: OrderStatusPage },
    ],
  })
}

describe('OrderStatusPage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    const menu = useMenuStore()
    menu.broths = broths
    menu.ingredients = ingredients
    menu.sauces = sauces

    const auth = useAuthStore()
    auth.user = {
      id: 1,
      name: 'Sokha Chan',
      email: 'sokha@example.com',
      phone: '012-345-678',
      role: 'customer',
    }
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders active multi-bowl order status, progress, pickup number, and receipt', async () => {
    const orders = useOrdersStore()
    orders.ordersById[1048] = makeMultiBowlOrder()

    const router = createTestRouter()
    await router.push('/orders/1048')
    await router.isReady()

    const wrapper = mount(OrderStatusPage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    const text = wrapper.text()
    expect(text).toContain('#1048')
    expect(text).toContain('Order received')
    expect(text).toContain('Your order is at the counter')
    expect(text).toContain('Pending')
    expect(text).toContain('2 bowls')
    expect(text).toContain('Bowl #1 Â· Mine')
    expect(text).toContain("Bowl #2 Â· Friend's")
    expect(text).toContain('Selected allergens: peanut, sesame, soy, wheat')
    expect(text).toContain('Total due at pickup')
    expect(text).toContain('$4.80')
  })

  it('renders declined order reason, hides progress, shows $0.00 payable, and restores all bowls on Edit order', async () => {
    const orders = useOrdersStore()
    orders.ordersById[1048] = makeMultiBowlOrder({
      status: 'declined',
      cutlery: true,
      declineReason: 'Chicken sold out right before prep.',
    })

    const draft = useOrderDraftStore()
    const router = createTestRouter()
    await router.push('/orders/1048')
    await router.isReady()

    const wrapper = mount(OrderStatusPage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    const text = wrapper.text()
    expect(text).toContain('Declined Â· Order #1048')
    expect(text).toContain("We can't make this bowl today.")
    expect(text).toContain('Chicken sold out right before prep.')
    expect(text).toContain('Amount payable for #1048: $0.00')
    expect(wrapper.find('nav[aria-label="Order progress"]').exists()).toBe(false)

    await wrapper.find('button.base-button').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/build')
    expect(draft.bowlCount).toBe(2)
    expect(draft.cutlery).toBe(true)
    expect(draft.bowls[0]!.selectedBrothId).toBe('mala')
    expect(draft.bowls[0]!.spiceLevel).toBe('extra-hot')
    expect(draft.bowls[0]!.ingredientQuantities).toEqual({ chicken: 1, 'bok-choy': 2 })
    expect(draft.bowls[0]!.sauceQuantities).toEqual({ sesame: 1 })
    expect(draft.bowls[1]!.selectedBrothId).toBe('tomato')
    expect(draft.bowls[1]!.ingredientQuantities).toEqual({ 'glass-noodles': 1 })
    expect(draft.bowls[1]!.sauceQuantities).toEqual({ peanut: 1 })
  })

  it('polls every 10 seconds while active and stops once collected', async () => {
    vi.useFakeTimers()

    const orders = useOrdersStore()
    const order = makeMultiBowlOrder({ status: 'preparing' })
    const fetchSpy = vi
      .spyOn(orders, 'fetchOrder')
      .mockResolvedValueOnce(order)
      .mockResolvedValueOnce({ ...order, status: 'collected' })

    const router = createTestRouter()
    await router.push('/orders/1048')
    await router.isReady()

    mount(OrderStatusPage, {
      global: { plugins: [router] },
    })
    await flushPromises()
    expect(fetchSpy).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(10_000)
    await flushPromises()
    expect(fetchSpy).toHaveBeenCalledTimes(2)

    // Polling should stop after reaching 'collected'
    await vi.advanceTimersByTimeAsync(20_000)
    await flushPromises()
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('shows 404 ErrorPage when order is missing or owned by another customer', async () => {
    const orders = useOrdersStore()
    orders.ordersById[9999] = makeMultiBowlOrder({ id: 9999, customerId: 999 })

    const router = createTestRouter()
    await router.push('/orders/9999')
    await router.isReady()

    const wrapper = mount(OrderStatusPage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('404')
    expect(wrapper.text()).toContain("We couldn't find that page")

    await router.push('/orders/123456')
    await flushPromises()
    expect(wrapper.text()).toContain('404')
  })
})
