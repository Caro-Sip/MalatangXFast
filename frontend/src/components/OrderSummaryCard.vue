<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { BowlSummaryData } from '@/types'
import { formatPrice } from '@/utils/formatPrice'
import BaseButton from './BaseButton.vue'
import BowlSummary from './BowlSummary.vue'
import TotalRow from './TotalRow.vue'

defineProps<{
  bowls: BowlSummaryData[]
  total: number
  loading?: boolean
  disabled?: boolean
}>()

defineEmits<{
  'place-order': []
}>()
</script>

<template>
  <aside class="order-summary" aria-label="Order summary">
    <header class="summary-head">
      <h2 class="title">
        {{ bowls.length === 1 ? 'Your bowl · 1' : `Your order · ${bowls.length} bowls` }}
      </h2>
      <RouterLink to="/build" class="edit-link">
        {{ bowls.length === 1 ? 'Edit bowl' : 'Edit bowls' }}
      </RouterLink>
    </header>

    <div class="bowls-list">
      <BowlSummary
        v-for="bowl in bowls"
        :key="bowl.id"
        :groups="bowl.groups"
        :bowl-number="bowl.bowlNumber"
        :label="bowl.label"
        :spice-level="bowl.spiceLevel"
        :subtotal="bowl.subtotal"
        :active="false"
        :can-remove="false"
      />
    </div>

    <hr class="divider" />

    <TotalRow label="Total due at pickup" :amount="total" />
    <p class="fine-print">Taxes included · No additional fees. No payment has been taken.</p>

    <BaseButton :loading="loading" :disabled="disabled" @click="$emit('place-order')">
      Place pickup order · {{ formatPrice(total) }}
    </BaseButton>

    <p class="submit-note">
      Your order will be sent to the counter for staff acceptance. Pay when you collect.
    </p>
  </aside>
</template>

<style scoped>
.order-summary {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem;
  background: var(--color-bg, #fff);
  border: 1px solid #e2ddd8;
  border-radius: var(--radius, 0.75rem);
}

.summary-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.75rem;
}

.title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 1.75rem;
  text-transform: uppercase;
  color: var(--color-text, #1e1e1e);
}

.edit-link {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-primary, #c70039);
  text-decoration: none;
  flex-shrink: 0;
}

.edit-link:hover {
  text-decoration: underline;
}

.bowls-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.divider {
  width: 100%;
  border: 0;
  border-top: 1px solid #e2ddd8;
  margin: 0.25rem 0;
}

.fine-print,
.submit-note {
  margin: 0;
  font-size: 0.75rem;
  color: var(--color-border-strong, #767676);
}

.order-summary :deep(.base-button) {
  width: 100%;
}
</style>
