<script setup lang="ts">
import type { Order } from '@/types'
import { SPICE_LABELS } from '@/constants'
import { formatPrice } from '@/utils/formatPrice'
import { formatRelativeTime } from '@/composables/useNow'
import { nextActionFor, STATUS_LABELS, STATUS_TONES } from '@/utils/orderStatus'
import StatusBadge from './StatusBadge.vue'

defineProps<{
  orders: Order[]
  selectedId: number | null
  busyIds: Record<number, boolean>
  now: Date
  heading: string
  emptyMessage: string
}>()

defineEmits<{
  select: [orderId: number]
  advance: [orderId: number]
}>()

function formatTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function summarizeBowls(order: Order): string {
  const countLabel = order.bowlCount === 1 ? '1 bowl' : `${order.bowlCount} bowls`
  const uniqueSpices = [...new Set(order.bowls.map((b) => SPICE_LABELS[b.spiceLevel]))]
  const spiceText = uniqueSpices.length ? ` · ${uniqueSpices.join(' & ')}` : ''
  return `${countLabel}${spiceText}`
}
</script>

<template>
  <section class="queue-card" aria-label="Order queue">
    <header class="card-head">
      <h2 class="card-title">{{ heading }}</h2>
      <span class="sort-hint">Received time · Oldest first</span>
    </header>

    <div v-if="orders.length === 0" class="empty">{{ emptyMessage }}</div>

    <div v-else class="table-wrap">
      <table class="queue-table">
        <thead>
          <tr>
            <th scope="col">Order</th>
            <th scope="col">Customer / Bowls</th>
            <th scope="col">Received</th>
            <th scope="col">Status</th>
            <th scope="col" class="col-action">Next action</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="order in orders"
            :key="order.id"
            class="queue-row"
            :class="{ 'is-selected': order.id === selectedId }"
            @click="$emit('select', order.id)"
          >
            <td>
              <div class="order-id">#{{ order.id }}</div>
              <div class="order-total">{{ formatPrice(order.totalPrice) }}</div>
            </td>

            <td>
              <div class="customer-name">{{ order.pickupName }}</div>
              <div class="bowl-meta">{{ summarizeBowls(order) }}</div>
            </td>

            <td>
              <div class="time-clock">{{ formatTime(order.createdAt) }}</div>
              <div class="time-rel">{{ formatRelativeTime(order.createdAt, now) }}</div>
            </td>

            <td>
              <StatusBadge
                :label="STATUS_LABELS[order.status]"
                :tone="STATUS_TONES[order.status]"
              />
            </td>

            <td class="col-action">
              <template v-if="nextActionFor(order.status)">
                <button
                  v-if="nextActionFor(order.status)!.nextStatus === null"
                  type="button"
                  class="row-btn"
                  :class="{ 'is-selected-btn': order.id === selectedId }"
                  @click.stop="$emit('select', order.id)"
                >
                  {{ order.id === selectedId ? 'Selected' : nextActionFor(order.status)!.label }}
                </button>
                <button
                  v-else
                  type="button"
                  class="row-btn"
                  :class="{ 'is-emphasis': nextActionFor(order.status)!.emphasis }"
                  :disabled="Boolean(busyIds[order.id])"
                  @click.stop="$emit('advance', order.id)"
                >
                  {{ busyIds[order.id] ? 'Updating…' : nextActionFor(order.status)!.label }}
                </button>
              </template>
              <span v-else class="no-action">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <footer class="card-foot">
      <span>Showing {{ orders.length }} {{ orders.length === 1 ? 'order' : 'orders' }}</span>
      <span class="foot-hint">Select an order to view its receipt →</span>
    </footer>
  </section>
</template>

<style scoped>
.queue-card {
  display: flex;
  flex-direction: column;
  background: var(--color-bg, #fff);
  border: 1px solid #e2ddd8;
  border-radius: var(--radius, 0.75rem);
  overflow: hidden;
}

.card-head,
.card-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  padding: 0.9rem 1.1rem;
}

.card-head {
  border-bottom: 1px solid #e2ddd8;
}

.card-foot {
  border-top: 1px solid #e2ddd8;
  font-size: 0.8rem;
  color: var(--color-border-strong, #767676);
}

.card-title {
  margin: 0;
  font-family: var(--font-body);
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--color-text, #1e1e1e);
}

.sort-hint {
  font-size: 0.8rem;
  color: var(--color-border-strong, #767676);
}

.foot-hint {
  color: var(--color-primary, #c70039);
  font-weight: 600;
}

.empty {
  padding: 2.5rem 1.25rem;
  text-align: center;
  color: var(--color-border-strong, #767676);
}

.table-wrap {
  overflow-x: auto;
}

.queue-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.9rem;
}

.queue-table th {
  padding: 0.65rem 1rem;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-border-strong, #767676);
  border-bottom: 1px solid #e2ddd8;
}

.queue-row {
  cursor: pointer;
  border-bottom: 1px solid #efeae4;
  transition: background-color 0.15s;
}

.queue-row:last-child {
  border-bottom: 0;
}

.queue-row:hover {
  background: var(--color-surface, #faf6f3);
}

.queue-row.is-selected {
  background: color-mix(in srgb, var(--color-brand, #f16244), white 91%);
  box-shadow: inset 3px 0 0 var(--color-brand, #f16244);
}

.queue-table td {
  padding: 0.85rem 1rem;
  vertical-align: middle;
}

.order-id,
.customer-name {
  font-weight: 700;
  color: var(--color-text, #1e1e1e);
}

.order-total,
.bowl-meta,
.time-rel {
  font-size: 0.8rem;
  color: var(--color-border-strong, #767676);
}

.time-clock {
  font-size: 0.875rem;
  color: var(--color-text, #1e1e1e);
}

.col-action {
  text-align: right;
  white-space: nowrap;
}

.row-btn {
  padding: 0.42rem 0.85rem;
  min-width: 7.5rem;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--color-text, #1e1e1e);
  background: var(--color-bg, #fff);
  border: 1px solid #d7d0c9;
  border-radius: 0.45rem;
  cursor: pointer;
}

.row-btn:hover:not(:disabled) {
  border-color: var(--color-primary-dark, #900c3f);
}

.row-btn.is-emphasis {
  background: var(--color-primary-dark, #900c3f);
  border-color: var(--color-primary-dark, #900c3f);
  color: #fff;
}

.row-btn.is-selected-btn {
  border-color: var(--color-brand, #f16244);
  color: var(--color-primary, #c70039);
}

.row-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.no-action {
  color: var(--color-border-strong, #767676);
}
</style>
