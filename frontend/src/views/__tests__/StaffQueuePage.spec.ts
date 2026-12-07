import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StaffOrderConflictError, useStaffOrdersStore } from '@/stores/staffOrdersStore'
import StaffQueuePage from '../StaffQueuePage.vue'

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: { template: '<div>Home</div>' } },
      { path: '/login', name: 'login', component: { template: '<div>Login</div>' } },
      { path: '/signup', name: 'signup', component: { template: '<div>SignUp</div>' } },
      { path: '/staff/orders', name: 'staff-orders', component: StaffQueuePage },
    ],
  })
}

describe('StaffQueuePage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders active queue sorted oldest-first with bowl counts and tab counts', async () => {
    const router = createTestRouter()
    await router.push('/staff/orders')
    await router.isReady()

    const wrapper = mount(StaffQueuePage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    const rows = wrapper.findAll('tbody tr')
    // Seeded active orders: #1042 (14m ago), #1043 (11m ago), #1044 (4m ago), #1045 (2m ago), #1046 (1m ago)
    expect(rows).toHaveLength(5)
    expect(rows[0]!.text()).toContain('#1042')
    expect(rows[0]!.text()).toContain('2 bowls')
    expect(rows[4]!.text()).toContain('#1046')

    const tabText = wrapper.find('[role="tablist"]').text()
    expect(tabText).toContain('Active· 5')
    expect(tabText).toContain('Pending· 2')
    expect(tabText).toContain('Collected· 1')
  })

  it('filters by tab and search field', async () => {
    const router = createTestRouter()
    await router.push('/staff/orders')
    await router.isReady()

    const wrapper = mount(StaffQueuePage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    const tabs = wrapper.findAll('[role="tab"]')
    const pendingTab = tabs.find((t) => t.text().includes('Pending'))!
    await pendingTab.trigger('click')
    expect(wrapper.findAll('tbody tr')).toHaveLength(2)

    const searchInput = wrapper.find('input[type="search"]')
    await searchInput.setValue('1045')
    const rowsById = wrapper.findAll('tbody tr')
    expect(rowsById).toHaveLength(1)
    expect(rowsById[0]!.text()).toContain('Sokha Chan')

    await searchInput.setValue('Dara')
    const rowsByName = wrapper.findAll('tbody tr')
    expect(rowsByName).toHaveLength(1)
    expect(rowsByName[0]!.text()).toContain('#1046')
  })

  it('inspects multi-bowl pending order, accepts it, and advances status through collected', async () => {
    const router = createTestRouter()
    await router.push('/staff/orders')
    await router.isReady()

    const wrapper = mount(StaffQueuePage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    // Select multi-bowl pending order #1045
    const row1045 = wrapper.findAll('tbody tr').find((r) => r.text().includes('#1045'))!
    await row1045.trigger('click')

    const detail = wrapper.find('aside[aria-label="Order details"]')
    expect(detail.text()).toContain('Order #1045')
    expect(detail.text()).toContain("Bowl #1 · Sokha's spicy")
    expect(detail.text()).toContain("Bowl #2 · Dara's mild")
    expect(detail.text()).toContain('Phone: 012-345-678')

    // Accept -> accepted
    await detail.find('button.base-button').trigger('click')
    await flushPromises()
    expect(detail.text()).toContain('Accepted')

    // Advance: accepted -> preparing -> ready -> collected
    await detail.find('button.base-button').trigger('click')
    await flushPromises()
    expect(detail.text()).toContain('Preparing')

    await detail.find('button.base-button').trigger('click')
    await flushPromises()
    expect(detail.text()).toContain('Ready for pickup')

    await detail.find('button.base-button').trigger('click')
    await flushPromises()
    expect(detail.text()).toContain('Collected')
  })

  it('requires a reason to decline a pending order and updates status', async () => {
    const router = createTestRouter()
    await router.push('/staff/orders')
    await router.isReady()

    const wrapper = mount(StaffQueuePage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    const row1046 = wrapper.findAll('tbody tr').find((r) => r.text().includes('#1046'))!
    await row1046.trigger('click')

    const detail = wrapper.find('aside[aria-label="Order details"]')
    await detail.find('button.decline-btn').trigger('click')

    // Submitting empty form shows validation error
    await detail.find('form.decline-form').trigger('submit')
    expect(detail.text()).toContain('Please enter a reason for the customer.')

    await detail.find('textarea').setValue('Tofu ran out.')
    await detail.find('form.decline-form').trigger('submit')
    await flushPromises()

    expect(detail.text()).toContain('Declined')
    expect(detail.text()).toContain('Tofu ran out.')
  })

  it('handles 409 stale-order conflicts by refreshing and showing message', async () => {
    const staffOrders = useStaffOrdersStore()
    const router = createTestRouter()
    await router.push('/staff/orders')
    await router.isReady()

    const wrapper = mount(StaffQueuePage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    const row1045 = wrapper.findAll('tbody tr').find((r) => r.text().includes('#1045'))!
    await row1045.trigger('click')

    const fetchSpy = vi.spyOn(staffOrders, 'fetch')
    vi.spyOn(staffOrders, 'updateStatus').mockRejectedValueOnce(new StaffOrderConflictError())

    const detail = wrapper.find('aside[aria-label="Order details"]')
    await detail.find('button.base-button').trigger('click')
    await flushPromises()

    expect(fetchSpy).toHaveBeenCalled()
    expect(detail.text()).toContain('This order was already updated.')
  })
})
