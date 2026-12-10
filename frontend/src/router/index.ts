import { createRouter, createWebHistory, type RouteRecordRaw, type Router } from 'vue-router'
import type { UserRole } from '@/types'
import { defaultRouteFor, useAuthStore } from '@/stores/auth'
import HomeView from '../views/HomeView.vue'
import LoginView from '@/views/LoginView.vue'
import SignUpView from '@/views/SignUpView.vue'
import BuildBowlPage from '@/views/BuildBowlPage.vue'
import ReviewOrderPage from '@/views/ReviewOrderPage.vue'
import OrderStatusPage from '@/views/OrderStatusPage.vue'
import StaffQueuePage from '@/views/StaffQueuePage.vue'
import AdminInventoryPage from '@/views/AdminInventoryPage.vue'
import AdminUsersPage from '@/views/AdminUsersPage.vue'
import ErrorPage from '@/views/ErrorPage.vue'

declare module 'vue-router' {
  interface RouteMeta {
    guestOnly?: boolean
    roles?: UserRole[]
  }
}

export const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: HomeView },
  { path: '/signup', name: 'signup', component: SignUpView, meta: { guestOnly: true } },
  { path: '/login', name: 'login', component: LoginView, meta: { guestOnly: true } },
  { path: '/build', name: 'build', component: BuildBowlPage, meta: { roles: ['customer'] } },
  { path: '/builder', redirect: '/build' },
  { path: '/review', name: 'review', component: ReviewOrderPage, meta: { roles: ['customer'] } },
  {
    path: '/orders/:id',
    name: 'order-status',
    component: OrderStatusPage,
    meta: { roles: ['customer'] },
  },
  {
    path: '/staff/orders',
    name: 'staff-orders',
    component: StaffQueuePage,
    meta: { roles: ['staff', 'admin'] },
  },
  {
    path: '/admin/inventory',
    name: 'admin-inventory',
    component: AdminInventoryPage,
    meta: { roles: ['admin'] },
  },
  {
    path: '/admin/users',
    name: 'admin-users',
    component: AdminUsersPage,
    meta: { roles: ['admin'] },
  },
  { path: '/forbidden', name: 'forbidden', component: ErrorPage, props: { kind: 'forbidden' } },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: ErrorPage,
    props: { kind: 'not-found' },
  },
]

export function applyAuthGuards(targetRouter: Router) {
  targetRouter.beforeEach((to) => {
    const auth = useAuthStore()

    if (to.meta.guestOnly && auth.isAuthenticated) {
      return defaultRouteFor(auth.role)
    }

    const allowedRoles = to.meta.roles
    if (allowedRoles?.length) {
      if (!auth.isAuthenticated) {
        return { path: '/login', query: { redirect: to.fullPath } }
      }
      if (!auth.role || !allowedRoles.includes(auth.role)) {
        return '/forbidden'
      }
    }

    return true
  })
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

applyAuthGuards(router)

export default router
