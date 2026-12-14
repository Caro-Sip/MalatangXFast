import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { broths, ingredients, sauces } from '@/test/fixtures/menu'
import { useAuthStore } from '@/stores/auth'
import { useMenuStore } from '@/stores/menuStore'
import { useOrderDraftStore } from '@/stores/orderDraftStore'
import { OrderSubmitError, useOrdersStore } from '@/stores/ordersStore'
import ReviewOrderPage from '../ReviewOrderPage.vue'

function createTestRouter(withOrderStatusRoute = false) {
  const routes = [
    { path: '/', name: 'home', component: { template: '<div>Home</div>' } },
    { path: '/login', name: 'login', component: { template: '<div>Login</div>' } },
    { path: '/signup', name: 'signup', component: { template: '<div>SignUp</div>' } },
    { path: '/build', name: 'build', component: { template: '<div>Build Page</div>' } },
    { path: '/review', name: 'review', component: ReviewOrderPage },
  ]
  if (withOrderStatusRoute) {
    routes.push({
      path: '/orders/:id',
      name: 'order-status',
      component: { template: '<div>Order Status</div>' },
    })
  }
  return createRouter({
    history: createMemoryHistory(),
    routes,
  })
}

describe('ReviewOrderPage', () => {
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

  it('redirects to /build when draft is empty or incomplete', async () => {
    const router = createTestRouter()
    await router.push('/review')
    await router.isReady()

    mount(ReviewOrderPage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/build')
  })

  it('renders multi-bowl summary, contact details, cutlery toggle, and allergens', async () => {
    const draft = useOrderDraftStore()
    draft.setBowlLabel('Mine')
    draft.selectBroth('mala')
    draft.setIngredientQuantity('chicken', 1)
    draft.addBowl()
    draft.setBowlLabel("Friend's")
    draft.selectBroth('tomato')
    draft.setSauceQuantity('peanut', 1)

    const router = createTestRouter()
    await router.push('/review')
    await router.isReady()

    const wrapper = mount(ReviewOrderPage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    const text = wrapper.text()
    expect(text).toContain('Your order Â· 2 bowls')
    expect(text).toContain('Bowl #1 Â· Mine')
    expect(text).toContain("Bowl #2 Â· Friend's")
    expect(text).toContain('Sokha Chan')
    expect(text).toContain('sokha@example.com')
    expect(text).toContain('012-345-678')
    expect(text).toContain('Selected allergens: peanut, soy, wheat')
    expect(text).toContain('No cutlery requested')

    const checkbox = wrapper.find('input[type="checkbox"]')
    await checkbox.setValue(true)
    expect(draft.cutlery).toBe(true)
    expect(wrapper.text()).toContain('Cutlery requested')
  })

  it('submits the order, clears the draft, and shows confirmation or navigates to order status', async () => {
    const draft = useOrderDraftStore()
    draft.selectBroth('mala')
    draft.setIngredientQuantity('chicken', 1)
    draft.setCutlery(true)

    const orders = useOrdersStore()
    const router = createTestRouter()
    await router.push('/review')
    await router.isReady()

    const wrapper = mount(ReviewOrderPage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    const submitSpy = vi.spyOn(orders, 'submit').mockResolvedValue({
      id: 42,
      customerId: 1,
      status: 'pending',
      cutlery: true,
      totalPrice: 2.25,
      bowlCount: 1,
      pickupName: 'Sokha Chan',
      pickupEmail: 'sokha@example.com',
      pickupPhone: '012-345-678',
      allergens: ['soy', 'wheat'],
      bowls: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })

    await wrapper.find('button.base-button').trigger('click')
    await flushPromises()

    expect(submitSpy).toHaveBeenCalledTimes(1)
    expect(draft.bowlCount).toBe(1)
    expect(draft.selectedBrothId).toBeNull()
    expect(wrapper.text()).toContain('Order #42')
    expect(wrapper.text()).toContain('Your order is waiting for staff acceptance.')
  })

  it('navigates to /orders/:id when order-status route is registered', async () => {
    const draft = useOrderDraftStore()
    draft.selectBroth('mala')

    const orders = useOrdersStore()
    vi.spyOn(orders, 'submit').mockResolvedValue({
      id: 77,
      customerId: 1,
      status: 'pending',
      cutlery: false,
      totalPrice: 1.25,
      bowlCount: 1,
      pickupName: 'Sokha Chan',
      pickupEmail: 'sokha@example.com',
      pickupPhone: '012-345-678',
      allergens: ['soy', 'wheat'],
      bowls: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })

    const router = createTestRouter(true)
    await router.push('/review')
    await router.isReady()

    const wrapper = mount(ReviewOrderPage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    await wrapper.find('button.base-button').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/orders/77')
  })

  it('shows exact error banners for 409 and network errors while keeping the draft intact', async () => {
    const draft = useOrderDraftStore()
    draft.selectBroth('mala')
    draft.setIngredientQuantity('chicken', 1)

    const orders = useOrdersStore()
    const router = createTestRouter()
    await router.push('/review')
    await router.isReady()

    const wrapper = mount(ReviewOrderPage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    vi.spyOn(orders, 'submit').mockRejectedValueOnce(
      new OrderSubmitError(409, 'ingredient_unavailable', 'Chicken unavailable', {
        ingredientName: 'Chicken',
      }),
    )
    await wrapper.find('button.base-button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain(
      'Chicken is no longer available. Go back and change your order.',
    )
    expect(draft.selectedBrothId).toBe('mala')

    vi.spyOn(orders, 'submit').mockRejectedValueOnce(
      new OrderSubmitError(409, 'order_already_pending', 'Pending order exists', { orderId: 10 }),
    )
    await wrapper.find('button.base-button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('You already have an order waiting for staff.')
    expect(draft.selectedBrothId).toBe('mala')

    vi.spyOn(orders, 'submit').mockRejectedValueOnce(new Error('Network down'))
    await wrapper.find('button.base-button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain(
      "We couldn't confirm your order. Check your current order before trying again.",
    )
    expect(draft.selectedBrothId).toBe('mala')
  })
})
