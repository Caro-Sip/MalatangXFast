import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAuthStore } from '@/stores/auth'
import ErrorPage from '../ErrorPage.vue'

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: { template: '<div>Home</div>' } },
      { path: '/login', name: 'login', component: { template: '<div>Login</div>' } },
      { path: '/signup', name: 'signup', component: { template: '<div>SignUp</div>' } },
      { path: '/staff/orders', name: 'staff-orders', component: { template: '<div>Staff</div>' } },
      { path: '/forbidden', name: 'forbidden', component: ErrorPage, props: { kind: 'forbidden' } },
    ],
  })
}

describe('ErrorPage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders 404 not-found content and links guest to /', async () => {
    const router = createTestRouter()
    await router.push('/forbidden')
    await router.isReady()

    const wrapper = mount(ErrorPage, {
      props: { kind: 'not-found' },
      global: { plugins: [router] },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('404')
    expect(wrapper.text()).toContain("We couldn't find that page")
    const link = wrapper.find('a.base-button')
    expect(link.attributes('href')).toBe('/')
  })

  it('renders 403 forbidden content and routes authenticated staff to /staff/orders', async () => {
    const auth = useAuthStore()
    auth.user = {
      id: 2,
      name: 'Staff',
      email: 'staff@malatangxfast.com',
      phone: '012-000-002',
      role: 'staff',
    }

    const router = createTestRouter()
    await router.push('/forbidden')
    await router.isReady()

    const wrapper = mount(ErrorPage, {
      props: { kind: 'forbidden' },
      global: { plugins: [router] },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('403')
    expect(wrapper.text()).toContain("You don't have access to this page")
    const link = wrapper.find('a.base-button')
    expect(link.attributes('href')).toBe('/staff/orders')
  })

  it('emits retry for generic error kind', async () => {
    const router = createTestRouter()
    await router.push('/')
    await router.isReady()

    const wrapper = mount(ErrorPage, {
      props: { kind: 'generic', embedded: true },
      global: { plugins: [router] },
    })

    expect(wrapper.text()).toContain('500')
    await wrapper.find('button.base-button').trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)
  })
})
