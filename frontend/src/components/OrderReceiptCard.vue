<script setup lang="ts">
import type { BowlSummaryData } from '@/types'
import BowlSummary from './BowlSummary.vue'
import AllergySummary from './AllergySummary.vue'
import TotalRow from './TotalRow.vue'

defineProps<{
  title: string
  subtitle: string
  bowls: BowlSummaryData[]
  allergens: string[]
  totalLabel: string
  total: number
  footnote?: string
  payableNote?: { title: string; subtitle?: string }
}>()
</script>

<template>
  <aside class="receipt-wrap" aria-label="Order receipt">
    <section class="receipt-card">
      <header class="receipt-head">
        <h2 class="title">{{ title }}</h2>
        <p class="subtitle">{{ subtitle }}</p>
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

      <AllergySummary :allergens="allergens" />
      <TotalRow :label="totalLabel" :amount="total" />
      <p v-if="footnote" class="footnote">{{ footnote }}</p>
    </section>

    <section v-if="payableNote" class="payable-card" aria-label="Amount payable">
      <p class="payable-title">{{ payableNote.title }}</p>
      <p v-if="payableNote.subtitle" class="payable-sub">{{ payableNote.subtitle }}</p>
    </section>
  </aside>
</template>

<style scoped>
.receipt-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.receipt-card,
.payable-card {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  padding: 1.5rem;
  background: var(--color-bg, #fff);
  border: 1px solid #e2ddd8;
  border-radius: var(--radius, 0.75rem);
}

.payable-card {
  gap: 0.25rem;
  padding: 1.1rem 1.5rem;
}

.receipt-head {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 1.65rem;
  text-transform: uppercase;
  color: var(--color-text, #1e1e1e);
}

.subtitle,
.footnote,
.payable-sub {
  margin: 0;
  font-size: 0.85rem;
  color: var(--color-border-strong, #767676);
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
  margin: 0.15rem 0;
}

.payable-title {
  margin: 0;
  font-weight: 700;
  color: var(--color-text, #1e1e1e);
}
</style>
