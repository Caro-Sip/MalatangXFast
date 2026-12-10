import { createMemoryHistory, createRouter } from 'vue-router'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { menuItemsFor } from '@/utils/navigation'
import UserMenu from '../UserMenu.vue'

function makeRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/build', component: { template: '<div />' } },
      { path: '/orders/:id', component: { template: '<div />' } },
      { path: '/staff/orders', component: { template: '<div />' } },
      { path: '/admin/inventory', component: { template: '<div />' } },
      { path: '/admin/users', component: { template: '<div />' } },
    ],
  })
}

describe('UserMenu', () => {
  it('opens dropdown, renders role-based menu items, and emits logout', async () => {
    const router = makeRouter()
    const wrapper = mount(UserMenu, {
      props: {
        user: {
          id: 3,
          name: 'Sokha Chan',
          email: 'sokha@example.com',
          phone: '012-345-678',
          role: 'customer',
        },
        items: menuItemsFor('customer', 1048),
      },
      global: { plugins: [router] },
    })

    expect(wrapper.find('[role="menu"]').exists()).toBe(false)
    await wrapper.find('button.menu-trigger').trigger('click')

    const menu = wrapper.find('[role="menu"]')
    expect(menu.exists()).toBe(true)
    expect(menu.text()).toContain('Build bowls')
    expect(menu.text()).toContain('Current order')

    await wrapper.find('button.logout-item').trigger('click')
    expect(wrapper.emitted('logout')).toHaveLength(1)
    expect(wrapper.find('[role="menu"]').exists()).toBe(false)
  })

  it('builds correct items for staff and admin roles', () => {
    expect(menuItemsFor('staff')).toEqual([{ label: 'Order queue', to: '/staff/orders' }])
    expect(menuItemsFor('admin')).toEqual([
      { label: 'Inventory', to: '/admin/inventory' },
      { label: 'Users', to: '/admin/users' },
      { label: 'Order queue', to: '/staff/orders' },
    ])
  })
})
