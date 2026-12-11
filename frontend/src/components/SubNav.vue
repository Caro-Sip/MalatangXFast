<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'

export interface SubNavLink {
  label: string
  to: string
}

defineProps<{
  links: SubNavLink[]
}>()

const route = useRoute()
</script>

<template>
  <nav class="sub-nav" aria-label="Section navigation">
    <div class="sub-nav-inner">
      <RouterLink
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        class="sub-link"
        :class="{ 'is-active': route.path === link.to }"
      >
        {{ link.label }}
      </RouterLink>
    </div>
  </nav>
</template>

<style scoped>
.sub-nav {
  background: var(--color-primary-dark, #900c3f);
  color: #fff;
}

.sub-nav-inner {
  max-width: 100rem;
  margin-inline: auto;
  padding: 0.65rem clamp(1rem, 2.5vw, 2.5rem);
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
}

.sub-link {
  font-size: 0.9rem;
  font-weight: 600;
  color: rgb(255 255 255 / 0.85);
  text-decoration: none;
  padding-bottom: 0.15rem;
  border-bottom: 2px solid transparent;
}

.sub-link:hover {
  color: #fff;
}

.sub-link.is-active {
  color: var(--color-accent, #ffc300);
  border-bottom-color: var(--color-accent, #ffc300);
}
</style>
