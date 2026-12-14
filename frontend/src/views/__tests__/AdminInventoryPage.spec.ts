import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { broths, ingredients, sauces } from '@/test/fixtures/menu'
import { useMenuStore } from '@/stores/menuStore'
import AdminInventoryPage from '../AdminInventoryPage.vue'

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: { template: '<div>Home</div>' } },
      { path: '/login', name: 'login', component: { template: '<div>Login</div>' } },
      { path: '/signup', name: 'signup', component: { template: '<div>SignUp</div>' } },
      { path: '/staff/orders', name: 'staff-orders', component: { template: '<div>Queue</div>' } },
      { path: '/admin/inventory', name: 'admin-inventory', component: AdminInventoryPage },
      { path: '/admin/users', name: 'admin-users', component: { template: '<div>Users</div>' } },
    ],
  })
}

describe('AdminInventoryPage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    const menu = useMenuStore()
    menu.broths = broths.map((b) => ({ ...b, stockQuantity: 80 }))
    menu.ingredients = ingredients.map((i) => ({
      ...i,
      stockQuantity: i.id === 'fish-balls' ? 8 : i.isAvailable ? 50 : 0,
    }))
    menu.sauces = sauces.map((s) => ({ ...s, stockQuantity: 90 }))
  })

  it('renders inventory table with category counts and Available/Low stock/Disabled badges', async () => {
    const router = createTestRouter()
    await router.push('/admin/inventory')
    await router.isReady()

    const wrapper = mount(AdminInventoryPage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    const tabText = wrapper.find('[role="tablist"]').text()
    expect(tabText).toContain('AllÂ· 23')
    expect(tabText).toContain('BrothÂ· 3')
    expect(tabText).toContain('NoodleÂ· 2')
    expect(tabText).toContain('MeatÂ· 3')
    expect(tabText).toContain('VegÂ· 7')
    expect(tabText).toContain('SauceÂ· 8')

    const text = wrapper.text()
    expect(text).toContain('Low stock')
    expect(text).toContain('Disabled')
    expect(text).toContain('Available')
  })

  it('filters rows when clicking category tabs', async () => {
    const router = createTestRouter()
    await router.push('/admin/inventory')
    await router.isReady()

    const wrapper = mount(AdminInventoryPage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    const brothTab = wrapper.findAll('[role="tab"]').find((t) => t.text().includes('Broth'))!
    await brothTab.trigger('click')
    expect(wrapper.findAll('tbody tr')).toHaveLength(3)

    const sauceTab = wrapper.findAll('[role="tab"]').find((t) => t.text().includes('Sauce'))!
    await sauceTab.trigger('click')
    expect(wrapper.findAll('tbody tr')).toHaveLength(8)
  })

  it('toggles ingredient availability without deleting', async () => {
    const menu = useMenuStore()
    const router = createTestRouter()
    await router.push('/admin/inventory')
    await router.isReady()

    const wrapper = mount(AdminInventoryPage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    const chickenRow = wrapper.findAll('tbody tr').find((r) => r.text().includes('Chicken'))!
    const toggleBtn = chickenRow.findAll('button').find((b) => b.text() === 'Disable')!
    await toggleBtn.trigger('click')
    await flushPromises()

    expect(menu.getIngredientById('chicken')!.isAvailable).toBe(false)
    expect(chickenRow.text()).toContain('Disabled')
    expect(chickenRow.text()).toContain('Enable')
  })

  it('validates and creates a new ingredient via modal', async () => {
    const menu = useMenuStore()
    const router = createTestRouter()
    await router.push('/admin/inventory')
    await router.isReady()

    const wrapper = mount(AdminInventoryPage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    await wrapper.find('header.top button.base-button').trigger('click')
    const dialog = wrapper.find('[role="dialog"]')
    expect(dialog.exists()).toBe(true)

    // Empty name validation
    await dialog.find('form').trigger('submit')
    expect(dialog.text()).toContain('Name is required.')

    await dialog.find('input[placeholder="e.g. Lotus root"]').setValue('Lotus Root')
    await dialog.find('select').setValue('veg')
    await dialog.find('input[type="number"][step="0.05"]').setValue('0.35')
    await dialog.find('input[placeholder="e.g. 60 g or 1 scoop"]').setValue('60 g')
    await dialog.find('input[type="number"][step="1"]').setValue('25')
    await dialog.find('input[placeholder="e.g. soy, wheat"]').setValue('soy, wheat')

    await dialog.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    const created = menu.getIngredientById('lotus-root')
    expect(created).toBeDefined()
    expect(created!.price).toBe(0.35)
    expect(created!.stockQuantity).toBe(25)
    expect(created!.allergens).toEqual(['soy', 'wheat'])
  })

  it('edits and restocks an existing ingredient via modal', async () => {
    const menu = useMenuStore()
    const router = createTestRouter()
    await router.push('/admin/inventory')
    await router.isReady()

    const wrapper = mount(AdminInventoryPage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    const fishRow = wrapper.findAll('tbody tr').find((r) => r.text().includes('Fish balls'))!
    const editBtn = fishRow.findAll('button').find((b) => b.text() === 'Edit')!
    await editBtn.trigger('click')

    const dialog = wrapper.find('[role="dialog"]')
    expect(dialog.text()).toContain('Edit Fish balls')

    await dialog.find('input[type="number"][step="1"]').setValue('40')
    await dialog.find('input[type="number"][step="0.05"]').setValue('0.75')
    await dialog.find('form').trigger('submit')
    await flushPromises()

    const updated = menu.getIngredientById('fish-balls')!
    expect(updated.stockQuantity).toBe(40)
    expect(updated.price).toBe(0.75)
    expect(fishRow.text()).toContain('Available')
  })
})
