import { createRouter, createWebHistory } from 'vue-router'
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

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/signup', name: 'signup', component: SignUpView },
    { path: '/login', name: 'login', component: LoginView },
    { path: '/build', name: 'build', component: BuildBowlPage },
    { path: '/builder', redirect: '/build' },
    { path: '/review', name: 'review', component: ReviewOrderPage },
    { path: '/orders/:id', name: 'order-status', component: OrderStatusPage },
    { path: '/staff/orders', name: 'staff-orders', component: StaffQueuePage },
    { path: '/admin/inventory', name: 'admin-inventory', component: AdminInventoryPage },
    { path: '/admin/users', name: 'admin-users', component: AdminUsersPage },
    { path: '/forbidden', name: 'forbidden', component: ErrorPage, props: { kind: 'forbidden' } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: ErrorPage, props: { kind: 'not-found' } },
  ],
})

export default router
