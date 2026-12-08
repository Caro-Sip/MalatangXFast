<script setup lang="ts">
import type { Ingredient } from '@/types'
import { CATEGORY_LABELS, LOW_STOCK_THRESHOLD } from '@/constants'
import { formatPrice } from '@/utils/formatPrice'
import AllergenLabel from './AllergenLabel.vue'
import StatusBadge from './StatusBadge.vue'

defineProps<{
  ingredients: Ingredient[]
  busyIds: Record<string, boolean>
}>()

defineEmits<{
  edit: [id: string]
  'toggle-available': [id: string]
}>()

function statusFor(item: Ingredient): { label: string; tone: 'success' | 'warning' | 'danger' } {
  if (!item.isAvailable) return { label: 'Disabled', tone: 'danger' }
  if ((item.stockQuantity ?? 0) <= LOW_STOCK_THRESHOLD) {
    return { label: 'Low stock', tone: 'warning' }
  }
  return { label: 'Available', tone: 'success' }
}
</script>

<template>
  <section class="table-card" aria-label="Ingredients inventory">
    <div v-if="ingredients.length === 0" class="empty">
      No ingredients in this category yet.
    </div>

    <div v-else class="table-wrap">
      <table class="inv-table">
        <thead>
          <tr>
            <th scope="col">Ingredient</th>
            <th scope="col">Category</th>
            <th scope="col">Price</th>
            <th scope="col">Allergens</th>
            <th scope="col">Stock</th>
            <th scope="col">Status</th>
            <th scope="col" class="col-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in ingredients" :key="item.id">
            <td>
              <div class="item-name">{{ item.name }}</div>
              <div v-if="item.portionLabel" class="item-portion">{{ item.portionLabel }}</div>
            </td>

            <td>{{ item.category ? CATEGORY_LABELS[item.category] : '—' }}</td>
            <td class="price-cell">{{ formatPrice(item.price) }}</td>

            <td>
              <AllergenLabel :allergens="item.allergens" />
            </td>

            <td class="stock-cell">{{ item.stockQuantity ?? 0 }}</td>

            <td>
              <StatusBadge
                :label="statusFor(item).label"
                :tone="statusFor(item).tone"
              />
            </td>

            <td class="col-actions">
              <div class="action-group">
                <button
                  type="button"
                  class="tbl-btn"
                  :disabled="Boolean(busyIds[item.id])"
                  @click="$emit('edit', item.id)"
                >
                  Edit
                </button>
                <button
                  type="button"
                  class="tbl-btn"
                  :class="{ 'is-enable': !item.isAvailable }"
                  :disabled="Boolean(busyIds[item.id])"
                  @click="$emit('toggle-available', item.id)"
                >
                  {{ item.isAvailable ? 'Disable' : 'Enable' }}
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.table-card {
  background: var(--color-bg, #fff);
  border: 1px solid #e2ddd8;
  border-radius: var(--radius, 0.75rem);
  overflow: hidden;
}

.empty {
  padding: 2.5rem 1.25rem;
  text-align: center;
  color: var(--color-border-strong, #767676);
}

.table-wrap {
  overflow-x: auto;
}

.inv-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.9rem;
}

.inv-table th {
  padding: 0.75rem 1rem;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-border-strong, #767676);
  border-bottom: 1px solid #e2ddd8;
  background: var(--color-surface, #faf6f3);
}

.inv-table td {
  padding: 0.85rem 1rem;
  border-bottom: 1px solid #efeae4;
  vertical-align: middle;
}

.inv-table tbody tr:last-child td {
  border-bottom: 0;
}

.item-name,
.price-cell,
.stock-cell {
  font-weight: 700;
  color: var(--color-text, #1e1e1e);
}

.item-portion {
  font-size: 0.8rem;
  color: var(--color-border-strong, #767676);
}

.col-actions {
  text-align: right;
  white-space: nowrap;
}

.action-group {
  display: inline-flex;
  gap: 0.45rem;
}

.tbl-btn {
  padding: 0.4rem 0.75rem;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--color-text, #1e1e1e);
  background: var(--color-bg, #fff);
  border: 1px solid #d7d0c9;
  border-radius: 0.45rem;
  cursor: pointer;
}

.tbl-btn:hover:not(:disabled) {
  border-color: var(--color-primary-dark, #900c3f);
}

.tbl-btn.is-enable {
  color: var(--color-success, #1b6e3c);
  border-color: var(--color-success, #1b6e3c);
}

.tbl-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
</style>
