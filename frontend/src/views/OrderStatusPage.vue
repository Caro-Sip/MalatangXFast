<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { BowlSummaryData, Order, OrderStatus, SummaryGroup, SummaryLine } from '@/types'
import { useAuthStore } from '@/stores/auth'
import { useOrderDraftStore } from '@/stores/orderDraftStore'
import { useOrdersStore } from '@/stores/ordersStore'
import { formatPrice } from '@/utils/formatPrice'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import StatusPanel from '@/components/StatusPanel.vue'
import OrderReceiptCard from '@/components/OrderReceiptCard.vue'
import PickupInfoCard from '@/components/PickupInfoCard.vue'
import InlineAlert from '@/components/InlineAlert.vue'
import BaseButton from '@/components/BaseButton.vue'
import ErrorPage from '@/views/ErrorPage.vue'

const POLL_INTERVAL_MS = 10_000
const PROGRESS_STEPS = ['Pending', 'Accepted', 'Preparing', 'Ready for pickup', 'Collected']
const ACTIVE_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'pending',
  'accepted',
  'preparing',
  'ready',
])

const toCents = (n: number) => Math.round(n * 100) / 100

interface StatusCopy {
  pageTitle: string
  eyebrow: string
  heading: string
  messages: string[]
  stepIndex: number
}

const STATUS_CONTENT: Record<OrderStatus, StatusCopy> = {
  pending: {
    pageTitle: 'Order received',
    eyebrow: 'Waiting for staff',
    heading: 'Your order is at the counter',
    messages: [
      'Received does not mean accepted. The counter team still needs to review your order.',
      'Preparation has not started. A pickup time is not confirmed yet.',
    ],
    stepIndex: 0,
  },
  accepted: {
    pageTitle: 'Order accepted',
    eyebrow: 'Accepted',
    heading: 'Staff accepted your order',
    messages: ['Your order is in the kitchen queue and will be started shortly.'],
    stepIndex: 1,
  },
  preparing: {
    pageTitle: 'Preparing your order',
    eyebrow: 'Preparing',
    heading: 'Your bowl is being made',
    messages: ['The kitchen is cooking your malatang now. Stay nearby for pickup.'],
    stepIndex: 2,
  },
  ready: {
    pageTitle: 'Ready for pickup',
    eyebrow: 'Ready for pickup',
    heading: 'Your bowl is ready',
    messages: ['Head to the main counter and show your pickup number to collect and pay.'],
    stepIndex: 3,
  },
  collected: {
    pageTitle: 'Order collected',
    eyebrow: 'Collected',
    heading: 'Enjoy your malatang',
    messages: ['Thanks for picking up your order!'],
    stepIndex: 4,
  },
  declined: {
    pageTitle: 'Order declined',
    eyebrow: 'Declined',
    heading: "We can't make this bowl today.",
    messages: [],
    stepIndex: 0,
  },
}

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const draft = useOrderDraftStore()
const orders = useOrdersStore()

const order = ref<Order | null>(null)
const isLoading = ref(true)
const loadError = ref<string | null>(null)
const isNotFound = ref(false)
let pollTimer: ReturnType<typeof setInterval> | null = null

const parsedOrderId = computed(() => {
  const raw = Number(route.params.id)
  return Number.isInteger(raw) && raw > 0 ? raw : null
})

function isAuthorizedToView(candidate: Order): boolean {
  if (candidate.customerId === null) return true
  if (!auth.user) return true
  if (auth.user.role !== 'customer') return true
  return String(candidate.customerId) === String(auth.user.id)
}

function stopPolling() {
  if (pollTimer !== null) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

function startPollingIfActive(current: Order | null) {
  stopPolling()
  if (!current || !ACTIVE_STATUSES.has(current.status)) return
  pollTimer = setInterval(() => {
    void loadOrder({ silent: true })
  }, POLL_INTERVAL_MS)
}

async function loadOrder(options: { silent?: boolean } = {}) {
  const id = parsedOrderId.value
  if (id === null) {
    isLoading.value = false
    isNotFound.value = true
    order.value = null
    stopPolling()
    return
  }

  if (!options.silent) {
    isLoading.value = true
  }
  loadError.value = null

  try {
    const fetched = await orders.fetchOrder(id)
    if (!fetched || !isAuthorizedToView(fetched)) {
      order.value = null
      isNotFound.value = true
      stopPolling()
      return
    }
    isNotFound.value = false
    order.value = fetched
    if (ACTIVE_STATUSES.has(fetched.status)) {
      if (pollTimer === null) startPollingIfActive(fetched)
    } else {
      stopPolling()
    }
  } catch {
    loadError.value = "We couldn't refresh your order status. Please try again."
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  void loadOrder()
})

watch(parsedOrderId, () => {
  stopPolling()
  void loadOrder()
})

onUnmounted(() => {
  stopPolling()
})

const receiptBowls = computed<BowlSummaryData[]>(() => {
  if (!order.value) return []

  return [...order.value.bowls]
    .sort((a, b) => a.bowlNumber - b.bowlNumber)
    .map((bowl) => {
      const bowlLines: SummaryLine[] = []
      const sauceLines: SummaryLine[] = []

      for (const item of bowl.items) {
        const line: SummaryLine = {
          id: item.ingredientId,
          name: item.category === 'broth' ? `${item.name} broth base` : item.name,
          quantity: item.quantity,
          price: toCents(item.unitPrice * item.quantity),
        }
        if (item.category === 'sauce') sauceLines.push(line)
        else bowlLines.push(line)
      }

      const groups: SummaryGroup[] = []
      if (bowlLines.length) {
        groups.push({
          id: 'bowl',
          title: 'Malatang bowl',
          subtotal: toCents(bowlLines.reduce((sum, l) => sum + l.price, 0)),
          lines: bowlLines,
        })
      }
      if (sauceLines.length) {
        groups.push({
          id: 'sauce',
          title: 'Custom sauce',
          subtotal: toCents(sauceLines.reduce((sum, l) => sum + l.price, 0)),
          lines: sauceLines,
        })
      }

      return {
        id: String(bowl.id),
        bowlNumber: bowl.bowlNumber,
        label: bowl.label ?? '',
        spiceLevel: bowl.spiceLevel,
        groups,
        subtotal: bowl.subtotalPrice,
        allergens: bowl.allergens,
        hasValidBroth: true,
      }
    })
})

const statusCopy = computed(() => {
  const status = order.value?.status ?? 'pending'
  return STATUS_CONTENT[status]
})

const isDeclined = computed(() => order.value?.status === 'declined')

const formattedTime = computed(() => {
  if (!order.value) return ''
  const parsed = new Date(order.value.createdAt)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
})

const receiptSubtitle = computed(() => {
  if (!order.value) return ''
  const bowlText = order.value.bowlCount === 1 ? '1 bowl' : `${order.value.bowlCount} bowls`
  const cutleryText = order.value.cutlery ? 'With cutlery' : 'No cutlery'
  return `${order.value.pickupName} · ${bowlText} · ${cutleryText}`
})

function editDeclinedOrder() {
  if (!order.value) return
  draft.restoreFromOrder(order.value)
  void router.push('/build')
}
</script>

<template>
  <DefaultLayout>
    <ErrorPage v-if="isNotFound" kind="not-found" embedded />

    <main v-else class="page" :class="{ 'is-declined-bg': isDeclined }">
      <div class="page-inner">
        <InlineAlert v-if="loadError">
          <span>{{ loadError }}</span>
          <BaseButton @click="loadOrder()">Try again</BaseButton>
        </InlineAlert>

        <p v-if="isLoading && !order" class="loading">Loading order status…</p>

        <template v-else-if="order">
          <template v-if="isDeclined">
            <p class="declined-crumb">
              Order #{{ order.id }} / Staff decision
            </p>

            <div class="layout">
              <div class="main-content">
                <StatusPanel
                  variant="declined"
                  :eyebrow="`Declined · Order #${order.id}`"
                  :heading="statusCopy.heading"
                  :messages="[
                    `${order.pickupName}, the counter team declined order #${order.id}. This order will not be prepared.`,
                    `Originally received ${formattedTime} · ${order.bowlCount === 1 ? '1 bowl' : `${order.bowlCount} bowls`}`,
                  ]"
                  :notice="{
                    title: 'Reason from the counter',
                    text: order.declineReason ?? 'Ingredient or prep issue at the counter.',
                    subtext:
                      'Update or replace unavailable items in your saved order before submitting a new pickup order.',
                  }"
                  payment-note="No payment has been taken. Nothing to refund."
                  action-label="Edit order"
                  footnote="Your order is saved. Editing does not reopen this order or place a new one."
                  @action="editDeclinedOrder"
                >
                  <template #footer>
                    <div class="declined-pickup">
                      <p class="declined-pickup-title">MalatangXFast · Main counter</p>
                      <p class="declined-pickup-meta">Counter pickup · Phnom Penh</p>
                      <p class="declined-pickup-meta">Next-available counter pickup · Pay at pickup</p>
                    </div>
                  </template>
                </StatusPanel>
              </div>

              <div class="side">
                <OrderReceiptCard
                  :title="`Declined order · #${order.id}`"
                  :subtitle="receiptSubtitle"
                  :bowls="receiptBowls"
                  :allergens="order.allergens"
                  total-label="Saved order total"
                  :total="order.totalPrice"
                  footnote="Taxes included · No additional fees"
                  :payable-note="{
                    title: `Amount payable for #${order.id}: $0.00`,
                    subtitle: `The ${formatPrice(order.totalPrice)} saved order is not a new purchase.`,
                  }"
                />
              </div>
            </div>
          </template>

          <template v-else>
            <header class="top">
              <div>
                <p class="top-eyebrow">Counter pickup · {{ order.pickupName }}</p>
                <h1 class="heading">{{ statusCopy.pageTitle }}</h1>
                <p class="submeta">
                  Order #{{ order.id }}<template v-if="formattedTime"> · {{ formattedTime }}</template>
                </p>
              </div>

              <div class="pickup-badge" aria-label="Pickup number">
                <span class="badge-label">Your pickup number</span>
                <span class="badge-num">#{{ order.id }}</span>
              </div>
            </header>

            <div class="layout">
              <div class="main-content">
                <StatusPanel
                  :eyebrow="statusCopy.eyebrow"
                  :heading="statusCopy.heading"
                  :messages="statusCopy.messages"
                  :steps="PROGRESS_STEPS"
                  :current-step="statusCopy.stepIndex"
                  :secondary-action-label="
                    ACTIVE_STATUSES.has(order.status) ? 'Refresh order status' : undefined
                  "
                  @secondary-action="loadOrder()"
                />

                <PickupInfoCard
                  location-name="MalatangXFast · Main counter"
                  address="Counter pickup · Phnom Penh"
                  subtitle="Next-available counter pickup · Pay at pickup"
                  :note="`Wait until your status says &quot;Ready for pickup&quot;. Then show #${order.id} and the name ${order.pickupName} at the main counter. Pay ${formatPrice(order.totalPrice)} when you collect. No payment has been taken.`"
                />
              </div>

              <div class="side">
                <OrderReceiptCard
                  title="Your pickup receipt"
                  :subtitle="receiptSubtitle"
                  :bowls="receiptBowls"
                  :allergens="order.allergens"
                  total-label="Total due at pickup"
                  :total="order.totalPrice"
                  footnote="Taxes included · No additional fees · No payment taken"
                />
              </div>
            </div>
          </template>
        </template>
      </div>
    </main>
  </DefaultLayout>
</template>

<style scoped>
.page {
  flex: 1;
  width: 100%;
  background: var(--color-surface, #faf6f3);
}

.page.is-declined-bg {
  background:
    linear-gradient(rgb(0 0 0 / 0.65), rgb(0 0 0 / 0.65)),
    url('@/assets/images/Background.jpg') center / cover no-repeat;
}

.page-inner {
  width: 100%;
  max-width: var(--max-width, 75rem);
  margin-inline: auto;
  padding: 1.5rem clamp(1rem, 2.5vw, 2.5rem) 3rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.loading {
  color: var(--color-border-strong, #767676);
  font-size: 1.05rem;
}

.top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 1rem;
}

.top-eyebrow {
  margin: 0 0 0.25rem;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-primary, #c70039);
}

.heading {
  margin: 0;
  font-family: var(--font-heading);
  font-size: clamp(2rem, 3.5vw, 2.75rem);
  text-transform: uppercase;
  color: var(--color-text, #1e1e1e);
}

.submeta {
  margin: 0.25rem 0 0;
  font-size: 0.9rem;
  color: var(--color-border-strong, #767676);
}

.pickup-badge {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 0.85rem 1.35rem;
  background: var(--color-primary-dark, #900c3f);
  border-radius: var(--radius, 0.75rem);
  color: #fff;
}

.badge-label {
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.9;
}

.badge-num {
  font-family: var(--font-heading);
  font-size: 2rem;
  line-height: 1.1;
  color: var(--color-accent, #ffc300);
}

.declined-crumb {
  margin: 0;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-accent, #ffc300);
}

.declined-pickup {
  padding-top: 0.75rem;
  border-top: 1px solid rgb(255 255 255 / 0.2);
}

.declined-pickup-title {
  margin: 0 0 0.2rem;
  font-weight: 700;
  color: var(--color-accent, #ffc300);
}

.declined-pickup-meta {
  margin: 0;
  font-size: 0.85rem;
  color: rgb(255 255 255 / 0.9);
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 23rem;
  gap: 1.5rem;
  align-items: start;
}

.main-content {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.side {
  position: sticky;
  top: 1rem;
}

@media (max-width: 64rem) {
  .layout {
    grid-template-columns: 1fr;
  }

  .side {
    position: static;
  }
}
</style>
