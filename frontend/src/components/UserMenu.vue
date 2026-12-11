<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { User } from '@/types'
import type { UserMenuItem } from '@/utils/navigation'

defineProps<{
  user: User
  items: UserMenuItem[]
}>()

const emit = defineEmits<{
  logout: []
}>()

const isOpen = ref(false)
const menuRef = ref<HTMLElement | null>(null)

function toggle() {
  isOpen.value = !isOpen.value
}

function close() {
  isOpen.value = false
}

function handleLogout() {
  close()
  emit('logout')
}

function onDocumentClick(event: MouseEvent) {
  if (!isOpen.value || !menuRef.value) return
  if (!menuRef.value.contains(event.target as Node)) {
    close()
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isOpen.value) {
    close()
  }
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div ref="menuRef" class="user-menu">
    <button
      type="button"
      class="menu-trigger"
      aria-haspopup="menu"
      :aria-expanded="isOpen"
      @click="toggle"
    >
      <span class="user-name">{{ user.name }}</span>
      <span class="role-chip">{{ user.role }}</span>
      <span class="caret" aria-hidden="true">{{ isOpen ? '▲' : '▼' }}</span>
    </button>

    <div v-if="isOpen" class="menu-dropdown" role="menu">
      <RouterLink
        v-for="item in items"
        :key="item.to"
        :to="item.to"
        class="menu-item"
        role="menuitem"
        @click="close"
      >
        {{ item.label }}
      </RouterLink>

      <hr v-if="items.length" class="menu-divider" />

      <button type="button" class="menu-item logout-item" role="menuitem" @click="handleLogout">
        Log out
      </button>
    </div>
  </div>
</template>

<style scoped>
.user-menu {
  position: relative;
}

.menu-trigger {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.35rem 0.65rem;
  font: inherit;
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--color-text, #1e1e1e);
  background: rgb(255 255 255 / 0.2);
  border: 1px solid rgb(0 0 0 / 0.15);
  border-radius: 999px;
  cursor: pointer;
}

.menu-trigger:hover {
  background: rgb(255 255 255 / 0.32);
}

.menu-trigger:focus-visible {
  outline: 3px solid var(--color-text, #1e1e1e);
  outline-offset: 2px;
}

.role-chip {
  padding: 0.08rem 0.4rem;
  font-size: 0.72rem;
  text-transform: capitalize;
  border-radius: 999px;
  background: var(--color-bg, #fff);
  color: var(--color-text-secondary, #363636);
}

.caret {
  font-size: 0.65rem;
  opacity: 0.8;
}

.menu-dropdown {
  position: absolute;
  right: 0;
  top: calc(100% + 0.45rem);
  min-width: 11.5rem;
  padding: 0.35rem;
  display: flex;
  flex-direction: column;
  background: var(--color-bg, #fff);
  border: 1px solid #e2ddd8;
  border-radius: 0.55rem;
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.16);
  z-index: 1001;
}

.menu-item {
  display: block;
  width: 100%;
  padding: 0.5rem 0.75rem;
  text-align: left;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--color-text, #1e1e1e);
  background: none;
  border: 0;
  border-radius: 0.35rem;
  text-decoration: none;
  cursor: pointer;
}

.menu-item:hover {
  background: var(--color-surface, #faf6f3);
}

.logout-item {
  color: var(--color-error, #b3261e);
}

.menu-divider {
  width: 100%;
  border: 0;
  border-top: 1px solid #efeae4;
  margin: 0.25rem 0;
}
</style>
