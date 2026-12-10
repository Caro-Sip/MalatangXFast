<script setup lang="ts">
withDefaults(
  defineProps<{
    label?: string
  }>(),
  { label: 'Loading…' },
)
</script>

<template>
  <div class="page-loader" role="status" aria-live="polite">
    <span class="spinner" aria-hidden="true"></span>
    <span class="loader-label">{{ label }}</span>
  </div>
</template>

<style scoped>
.page-loader {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  background: var(--color-bg, #fff);
  color: var(--color-text-secondary, #363636);
}

.spinner {
  width: 2.25rem;
  height: 2.25rem;
  border: 3px solid #e2ddd8;
  border-top-color: var(--color-primary, #c70039);
  border-radius: 50%;
  animation: spin 0.75s linear infinite;
}

.loader-label {
  font-size: 0.95rem;
  font-weight: 600;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation: none;
  }
}
</style>
