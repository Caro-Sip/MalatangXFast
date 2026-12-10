<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useOrdersStore } from '@/stores/ordersStore'
import { menuItemsFor } from '@/utils/navigation'
import UserMenu from './UserMenu.vue'

const auth = useAuthStore()
const orders = useOrdersStore()
const router = useRouter()

const menuItems = computed(() => menuItemsFor(auth.role, orders.latestOrderId))

function handleLogout() {
  auth.logout()
  void router.push('/')
}
</script>

<template>
  <header class="site-header">
    <div class="header-content">
      <RouterLink to="/" class="logo">MalatangXFast</RouterLink>
      <nav class="nav">
        <UserMenu
          v-if="auth.isAuthenticated && auth.user"
          :user="auth.user"
          :items="menuItems"
          @logout="handleLogout"
        />
        <RouterLink v-else to="/login" class="nav-link">Login</RouterLink>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 1000;
  padding: 0.75rem clamp(1rem, 2.5vw, 2.5rem);
  background: var(--color-brand);
  box-shadow: 0 2px 6px rgb(0 0 0 / 0.12);
}

.header-content {
  max-width: 100rem;
  margin-inline: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.logo {
  font-family: var(--font-heading);
  font-size: clamp(1rem, 2.5vw, 1.25rem);
  font-weight: normal;
  color: var(--color-text);
  text-decoration: none;
}

.logo:focus-visible {
  outline: 3px solid var(--color-text);
  outline-offset: 2px;
  border-radius: 4px;
}

.nav {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.nav-link {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--color-text);
  text-decoration: none;
  font: inherit;
  font-size: 0.95rem;
  font-weight: 600;
}

.nav-link:hover {
  text-decoration: underline;
}

.nav-link:focus-visible {
  outline: 3px solid var(--color-text);
  outline-offset: 2px;
  border-radius: 4px;
}

@media (max-width: 48rem) {
  .site-header {
    padding-block: 0.5rem;
  }
}
</style>
