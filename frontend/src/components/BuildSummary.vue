<script setup lang="ts">
import type { BowlSummaryData } from '@/types'
import { formatPrice } from '@/utils/formatPrice'
import BaseButton from './BaseButton.vue'
import BowlSummary from './BowlSummary.vue'
import AllergySummary from './AllergySummary.vue'
import TotalRow from './TotalRow.vue'

// TODO(multi-bowl): Update props and template to summarize multiple bowls per order.
// See docs/adr/0001-multi-bowl-orders.md and docs/api-contract.md.
// Planned changes:
// - Replace single `groups` + `spiceLevel` props with a `bowls` list (each with bowlNumber, optional label, spiceLevel, subtotal, groups, allergens).
// - Replace the hardcoded `1 bowl · {{ SPICE_LABELS[spiceLevel] }} heat` meta text with dynamic bowl count (e.g. `2 bowls`) and per-bowl heat labels.
// - Emit edit/remove/add-bowl events so customers can manage bowls directly from the summary sidebar.
defineProps<{
  bowls: BowlSummaryData[]
  activeBowlIndex: number
  total: number
  allergens: string[]
  customerName: string
  cutlery: boolean
  canReview: boolean
  canAddBowl: boolean
  incompleteBowlNumbers: number[]
}>()

defineEmits<{
  review: []
  selectBowl: [index: number]
  removeBowl: [index: number]
  addBowl: []
  'update:cutlery': [value: boolean]
}>()
</script>

<template>
  <aside class="summary" aria-label="Your order">
    <h2 class="title">{{ bowls.length === 1 ? 'Your bowl' : 'Your order' }}</h2>
    <p class="meta">
      {{ customerName }} · {{ bowls.length }} {{ bowls.length === 1 ? 'bowl' : 'bowls' }} ·
      {{ cutlery ? 'With cutlery' : 'No cutlery' }}
    </p>

    <div class="bowls-list">
      <BowlSummary
        v-for="(bowl, index) in bowls"
        :key="bowl.id"
        :groups="bowl.groups"
        :bowl-number="bowl.bowlNumber"
        :label="bowl.label"
        :spice-level="bowl.spiceLevel"
        :subtotal="bowl.subtotal"
        :active="index === activeBowlIndex"
        :can-remove="bowls.length > 1"
        @select="$emit('selectBowl', index)"
        @remove="$emit('removeBowl', index)"
      />
    </div>

    <button
      type="button"
      class="add-bowl-btn"
      :disabled="!canAddBowl"
      @click="$emit('addBowl')"
    >
      + Add another bowl
    </button>

    <label class="cutlery-toggle">
      <input
        type="checkbox"
        :checked="cutlery"
        @change="$emit('update:cutlery', ($event.target as HTMLInputElement).checked)"
      />
      <span>Include cutlery for this order</span>
    </label>

    <hr class="divider" />

    <AllergySummary :allergens="allergens" />
    <TotalRow label="Due at pickup" :amount="total" />
    <p class="fine-print">Taxes included · No additional fees · No payment taken</p>

    <p v-if="!canReview && incompleteBowlNumbers.length" class="incomplete-hint">
      Choose a broth for Bowl #{{ incompleteBowlNumbers[0] }} to review your order.
    </p>

    <BaseButton :disabled="!canReview" @click="$emit('review')">
      Review pickup order · {{ formatPrice(total) }}
    </BaseButton>
  </aside>
</template>

<style scoped>
.summary {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem;
  background: var(--color-surface, #faf6f3);
  border: 1px solid #e2ddd8;
  border-radius: var(--radius, 0.75rem);
}

.title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 1.75rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-text, #1e1e1e);
}

.meta,
.incomplete-hint {
  margin: 0;
  font-size: 0.9rem;
  color: var(--color-border-strong, #767676);
}

.incomplete-hint {
  color: var(--color-warning, #8a5a00);
}

.bowls-list {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.add-bowl-btn {
  width: 100%;
  padding: 0.55rem 0.75rem;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--color-primary, #c70039);
  background: var(--color-bg, #fff);
  border: 1px dashed var(--color-primary, #c70039);
  border-radius: var(--radius, 0.75rem);
  cursor: pointer;
}

.add-bowl-btn:hover:not(:disabled) {
  background: color-mix(in srgb, var(--color-primary, #c70039), transparent 94%);
}

.add-bowl-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.cutlery-toggle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9rem;
  color: var(--color-text-secondary, #363636);
  cursor: pointer;
}

.divider {
  width: 100%;
  border: 0;
  border-top: 1px solid #e2ddd8;
  margin: 0.25rem 0;
}

.fine-print {
  margin: 0;
  font-size: 0.75rem;
  color: var(--color-border-strong, #767676);
}

.summary :deep(.base-button) {
  width: 100%;
}
</style>
