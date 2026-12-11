<script setup lang="ts">
import { RouterLink } from 'vue-router'

defineProps<{
  to: string
  label: string
}>()
</script>

<template>
  <RouterLink :to="to" class="back-link">
    <span aria-hidden="true">←</span>
    <span>{{ label }}</span>
  </RouterLink>
</template>

<style scoped>
.back-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--color-primary, #c70039);
  text-decoration: none;
}

.back-link:hover {
  text-decoration: underline;
}

.back-link:focus-visible {
  outline: 2px solid var(--color-brand, #f16244);
  outline-offset: 2px;
  border-radius: 0.25rem;
}
</style>
