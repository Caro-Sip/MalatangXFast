import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAuthStore } from '@/stores/auth'
import { applyAuthGuards, routes } from '../index'

function makeRouter() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes,
  })
  applyAuthGuards(router)
  return router
}

describe('Router auth & role guards', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('redirects guests away from protected routes to /login with redirect query', async () => {
    const router = makeRouter()

    for (const path of ['/build', '/review', '/orders/1001', '/staff/orders', '/admin/inventory', '/admin/users']) {
      await router.push(path)
      expect(router.currentRoute.value.path).toBe('/login')
      expect(router.currentRoute.value.query.redirect).toBe(path)
    }
  })

  it('redirects authenticated users away from /login and /signup to defaultRouteFor(role)', async () => {
    const auth = useAuthStore()
    const router = makeRouter()

    auth.user = { id: 3, name: 'Sokha', email: 'sokha@example.com', phone: '012', role: 'customer' }
    await router.push('/login')
    expect(router.currentRoute.value.path).toBe('/build')

    auth.user = { id: 2, name: 'Staff', email: 'staff@malatangxfast.com', phone: '012', role: 'staff' }
    await router.push('/signup')
    expect(router.currentRoute.value.path).toBe('/staff/orders')

    auth.user = { id: 1, name: 'Admin', email: 'admin@malatangxfast.com', phone: '012', role: 'admin' }
    await router.push('/login')
    expect(router.currentRoute.value.path).toBe('/admin/inventory')
  })

  it('allows customer on customer routes and blocks staff/admin routes with /forbidden', async () => {
    const auth = useAuthStore()
    auth.user = { id: 3, name: 'Sokha', email: 'sokha@example.com', phone: '012', role: 'customer' }
    const router = makeRouter()

    await router.push('/build')
    expect(router.currentRoute.value.path).toBe('/build')

    await router.push('/staff/orders')
    expect(router.currentRoute.value.path).toBe('/forbidden')

    await router.push('/admin/inventory')
    expect(router.currentRoute.value.path).toBe('/forbidden')
  })

  it('allows staff on /staff/orders and blocks customer/admin routes with /forbidden', async () => {
    const auth = useAuthStore()
    auth.user = { id: 2, name: 'Staff', email: 'staff@malatangxfast.com', phone: '012', role: 'staff' }
    const router = makeRouter()

    await router.push('/staff/orders')
    expect(router.currentRoute.value.path).toBe('/staff/orders')

    await router.push('/build')
    expect(router.currentRoute.value.path).toBe('/forbidden')

    await router.push('/admin/users')
    expect(router.currentRoute.value.path).toBe('/forbidden')
  })

  it('allows admin on /admin/* and /staff/orders and blocks customer routes with /forbidden', async () => {
    const auth = useAuthStore()
    auth.user = { id: 1, name: 'Admin', email: 'admin@malatangxfast.com', phone: '012', role: 'admin' }
    const router = makeRouter()

    await router.push('/admin/inventory')
    expect(router.currentRoute.value.path).toBe('/admin/inventory')

    await router.push('/admin/users')
    expect(router.currentRoute.value.path).toBe('/admin/users')

    await router.push('/staff/orders')
    expect(router.currentRoute.value.path).toBe('/staff/orders')

    await router.push('/build')
    expect(router.currentRoute.value.path).toBe('/forbidden')
  })
})
