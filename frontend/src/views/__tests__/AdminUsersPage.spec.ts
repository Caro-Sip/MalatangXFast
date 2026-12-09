import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAuthStore } from '@/stores/auth'
import { useUsersStore } from '@/stores/usersStore'
import AdminUsersPage from '../AdminUsersPage.vue'

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: { template: '<div>Home</div>' } },
      { path: '/login', name: 'login', component: { template: '<div>Login</div>' } },
      { path: '/signup', name: 'signup', component: { template: '<div>SignUp</div>' } },
      { path: '/staff/orders', name: 'staff-orders', component: { template: '<div>Queue</div>' } },
      { path: '/admin/inventory', name: 'admin-inventory', component: { template: '<div>Inventory</div>' } },
      { path: '/admin/users', name: 'admin-users', component: AdminUsersPage },
    ],
  })
}

describe('AdminUsersPage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    const auth = useAuthStore()
    auth.user = {
      id: 1,
      name: 'Admin User',
      email: 'admin@malatangxfast.com',
      phone: '012-000-001',
      role: 'admin',
    }
  })

  it('renders seeded users with role badges and filters by name or email', async () => {
    const router = createTestRouter()
    await router.push('/admin/users')
    await router.isReady()

    const wrapper = mount(AdminUsersPage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    expect(wrapper.findAll('tbody tr')).toHaveLength(4)
    expect(wrapper.text()).toContain('You')

    const search = wrapper.find('input[type="search"]')
    await search.setValue('sokha')
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.text()).toContain('Sokha Chan')

    await search.setValue('staff@malatangxfast.com')
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.text()).toContain('Kitchen Staff')
  })

  it('validates and creates a user via modal and rejects duplicate email', async () => {
    const usersStore = useUsersStore()
    const router = createTestRouter()
    await router.push('/admin/users')
    await router.isReady()

    const wrapper = mount(AdminUsersPage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    await wrapper.find('header.top button.base-button').trigger('click')
    const dialog = wrapper.find('[role="dialog"]')

    // Empty submit triggers validation
    await dialog.find('form').trigger('submit')
    expect(dialog.text()).toContain('Name is required.')
    expect(dialog.text()).toContain('Password must be at least 8 characters.')

    // Duplicate email surfaces serverFieldErrors
    await dialog.find('input[placeholder="e.g. Sokha Chan"]').setValue('Duplicate User')
    await dialog.find('input[type="email"]').setValue('sokha@example.com')
    await dialog.find('input[type="tel"]').setValue('012-888-999')
    await dialog.find('input[type="password"]').setValue('password123')
    await dialog.find('form').trigger('submit')
    await flushPromises()
    expect(dialog.text()).toContain('This email is already registered.')

    // Valid new staff user succeeds
    await dialog.find('input[type="email"]').setValue('newstaff@malatangxfast.com')
    await dialog.find('select').setValue('staff')
    await dialog.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(usersStore.users.some((u) => u.email === 'newstaff@malatangxfast.com' && u.role === 'staff')).toBe(true)
  })

  it('edits an existing user role and blocks demoting the last remaining admin', async () => {
    const usersStore = useUsersStore()
    const router = createTestRouter()
    await router.push('/admin/users')
    await router.isReady()

    const wrapper = mount(AdminUsersPage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    // Try demoting the only admin (#1) -> blocked by guard
    const adminRow = wrapper.findAll('tbody tr').find((r) => r.text().includes('Admin User'))!
    await adminRow.findAll('button').find((b) => b.text() === 'Edit')!.trigger('click')
    const dialog = wrapper.find('[role="dialog"]')
    await dialog.find('select').setValue('staff')
    await dialog.find('form').trigger('submit')
    await flushPromises()
    expect(dialog.text()).toContain('Cannot demote the last remaining admin.')
    await dialog.find('button.cancel-btn').trigger('click')

    // Promote Sokha (#3) to staff
    const sokhaRow = wrapper.findAll('tbody tr').find((r) => r.text().includes('Sokha Chan'))!
    await sokhaRow.findAll('button').find((b) => b.text() === 'Edit')!.trigger('click')
    const editDialog = wrapper.find('[role="dialog"]')
    await editDialog.find('select').setValue('staff')
    await editDialog.find('form').trigger('submit')
    await flushPromises()

    expect(usersStore.users.find((u) => u.email === 'sokha@example.com')!.role).toBe('staff')
  })

  it('deletes a customer via ConfirmDialog while disabling Delete for self and last admin', async () => {
    const usersStore = useUsersStore()
    const router = createTestRouter()
    await router.push('/admin/users')
    await router.isReady()

    const wrapper = mount(AdminUsersPage, {
      global: { plugins: [router] },
    })
    await flushPromises()

    // Admin self Delete button is disabled
    const adminRow = wrapper.findAll('tbody tr').find((r) => r.text().includes('Admin User'))!
    const adminDeleteBtn = adminRow.findAll('button').find((b) => b.text() === 'Delete')!
    expect((adminDeleteBtn.element as HTMLButtonElement).disabled).toBe(true)

    // Delete customer Dara (#4) via ConfirmDialog
    const daraRow = wrapper.findAll('tbody tr').find((r) => r.text().includes('Dara Kem'))!
    await daraRow.findAll('button').find((b) => b.text() === 'Delete')!.trigger('click')

    const confirm = wrapper.find('[role="alertdialog"]')
    expect(confirm.exists()).toBe(true)
    expect(confirm.text()).toContain('Delete Dara Kem?')

    await confirm.find('button.confirm-btn').trigger('click')
    await flushPromises()

    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false)
    expect(usersStore.users.some((u) => u.email === 'dara@example.com')).toBe(false)
  })
})
