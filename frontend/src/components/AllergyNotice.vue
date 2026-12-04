<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  allergens: string[]
}>()

const allergenText = computed(() =>
  props.allergens.length ? props.allergens.join(', ') : 'none listed',
)
</script>

<template>
  <aside class="allergy-notice" aria-label="Allergen check">
    <h2 class="notice-title">Check your ingredients before placing your order</h2>
    <p class="notice-body">
      Selected allergens: {{ allergenText }}. Shared-kitchen cross-contact is possible; speak to
      staff about allergies.
    </p>
  </aside>
</template>

<style scoped>
.allergy-notice {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 1.1rem 1.25rem;
  background: var(--color-warning-bg, #fff4d6);
  border: 1px solid color-mix(in srgb, var(--color-border, #d5b336), transparent 35%);
  border-radius: var(--radius, 0.75rem);
  color: var(--color-text, #1e1e1e);
}

.notice-title {
  margin: 0;
  font-family: var(--font-body);
  font-size: 0.95rem;
  font-weight: 700;
}

.notice-body {
  margin: 0;
  font-size: 0.9rem;
  color: var(--color-text-secondary, #363636);
}
</style>
