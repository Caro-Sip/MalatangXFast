<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Order } from '@/types'
import { nextActionFor, orderToBowlSummaries, STATUS_LABELS, STATUS_TONES } from '@/utils/orderStatus'
import StatusBadge from './StatusBadge.vue'
import BowlSummary from './BowlSummary.vue'
import AllergySummary from './AllergySummary.vue'
import TotalRow from './TotalRow.vue'
import NoticeBox from './NoticeBox.vue'
import InlineAlert from './InlineAlert.vue'
import BaseButton from './BaseButton.vue'
import DeclineReasonForm from './DeclineReasonForm.vue'

const props = defineProps<{
  order: Order | null
  busy?: boolean
  error?: string | null
}>()

const emit = defineEmits<{
  accept: [orderId: number]
  decline: [orderId: number, reason: string]
  advance: [orderId: number]
}>()

const isDeclining = ref(false)

watch(
  () => [props.order?.id, props.order?.status],
  () => {
    isDeclining.value = false
  },
)

const bowls = computed(() => (props.order ? orderToBowlSummaries(props.order) : []))
const nextAction = computed(() => (props.order ? nextActionFor(props.order.status) : null))

function formatTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function submitDecline(reason: string) {
  if (!props.order) return
  emit('decline', props.order.id, reason)
}
</script>

<template>
  <aside class="detail-panel" aria-label="Order details">
    <p v-if="!order" class="empty">
      Select an order from the queue to inspect its bowls and take action.
    </p>

    <template v-else>
      <header class="detail-head">
        <div>
          <h2 class="order-title">Order #{{ order.id }}</h2>
          <p class="customer-name">{{ order.pickupName }}</p>
          <p class="meta">
            Received {{ formatTime(order.createdAt) }} ·
            {{ order.bowlCount === 1 ? '1 bowl' : `${order.bowlCount} bowls` }} ·
            {{ order.cutlery ? 'With cutlery' : 'No cutlery' }}
          </p>
          <p class="phone">Phone: {{ order.pickupPhone }}</p>
        </div>

        <StatusBadge :label="STATUS_LABELS[order.status]" :tone="STATUS_TONES[order.status]" />
      </header>

      <InlineAlert v-if="error" :message="error" />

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

      <AllergySummary :allergens="order.allergens" />
      <TotalRow label="Amount due · Pay at pickup" :amount="order.totalPrice" />

      <NoticeBox
        v-if="order.status === 'declined' && order.declineReason"
        title="Decline reason"
        :text="order.declineReason"
      />

      <template v-if="order.status === 'pending'">
        <DeclineReasonForm
          v-if="isDeclining"
          :loading="busy"
          @submit="submitDecline"
          @cancel="isDeclining = false"
        />

        <div v-else class="decision-bar">
          <button
            type="button"
            class="decline-btn"
            :disabled="busy"
            @click="isDeclining = true"
          >
            Decline · Add reason
          </button>
          <BaseButton :loading="busy" @click="$emit('accept', order.id)">
            Accept order
          </BaseButton>
        </div>
        <p class="decision-note">
          Decline requires a customer-visible reason. No payment has been taken.
        </p>
      </template>

      <template v-else-if="nextAction && nextAction.nextStatus">
        <BaseButton :loading="busy" @click="$emit('advance', order.id)">
          {{ nextAction.label }}
        </BaseButton>
      </template>
    </template>
  </aside>
</template>

<style scoped>
.detail-panel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem;
  background: var(--color-bg, #fff);
  border: 1px solid #e2ddd8;
  border-radius: var(--radius, 0.75rem);
}

.empty {
  margin: 2rem 0;
  text-align: center;
  color: var(--color-border-strong, #767676);
}

.detail-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.75rem;
}

.order-title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 1.6rem;
  text-transform: uppercase;
  color: var(--color-text, #1e1e1e);
}

.customer-name {
  margin: 0.15rem 0 0;
  font-weight: 700;
  color: var(--color-text, #1e1e1e);
}

.meta,
.phone,
.decision-note {
  margin: 0.15rem 0 0;
  font-size: 0.85rem;
  color: var(--color-border-strong, #767676);
}

.phone {
  color: var(--color-text-secondary, #363636);
  font-weight: 600;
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

.decision-bar {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.65rem;
}

.decline-btn {
  padding: var(--space-sm, 0.75rem) 0.9rem;
  font: inherit;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--color-error, #b3261e);
  background: var(--color-bg, #fff);
  border: 1px solid var(--color-error, #b3261e);
  border-radius: var(--radius, 0.75rem);
  cursor: pointer;
}

.decline-btn:hover:not(:disabled) {
  background: var(--color-error-bg, #fdecea);
}

.decline-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.detail-panel :deep(.base-button) {
  width: 100%;
  font-size: 0.95rem;
}
</style>
