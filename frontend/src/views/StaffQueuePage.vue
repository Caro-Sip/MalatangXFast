<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { Order, OrderStatus } from '@/types'
import { useAuthStore } from '@/stores/auth'
import { StaffOrderConflictError, useStaffOrdersStore } from '@/stores/staffOrdersStore'
import { useNow } from '@/composables/useNow'
import { nextActionFor } from '@/utils/orderStatus'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import SubNav, { type SubNavLink } from '@/components/SubNav.vue'
import TabBar, { type TabItem } from '@/components/TabBar.vue'
import SearchField from '@/components/SearchField.vue'
import OrderQueueTable from '@/components/OrderQueueTable.vue'
import OrderDetailPanel from '@/components/OrderDetailPanel.vue'
import InlineAlert from '@/components/InlineAlert.vue'

type QueueTabKey = 'active' | OrderStatus

const ADMIN_LINKS: SubNavLink[] = [
  { label: 'Inventory', to: '/admin/inventory' },
  { label: 'Users', to: '/admin/users' },
  { label: 'Order queue', to: '/staff/orders' },
]

const ACTIVE_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'pending',
  'accepted',
  'preparing',
  'ready',
])

const auth = useAuthStore()
const staffOrders = useStaffOrdersStore()
const { now } = useNow()

const activeTab = ref<QueueTabKey>('active')
const searchTerm = ref('')
const selectedOrderId = ref<number | null>(null)
const actionError = ref<string | null>(null)

function isToday(iso: string, refDate: Date): boolean {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return false
  return (
    d.getFullYear() === refDate.getFullYear() &&
    d.getMonth() === refDate.getMonth() &&
    d.getDate() === refDate.getDate()
  )
}

function ordersForTab(tab: QueueTabKey): Order[] {
  return staffOrders.orders.filter((o) => {
    if (tab === 'active') return ACTIVE_STATUSES.has(o.status)
    if (tab === 'collected' || tab === 'declined') {
      return o.status === tab && isToday(o.updatedAt, now.value)
    }
    return o.status === tab
  })
}

const tabs = computed<TabItem[]>(() => [
  { key: 'active', label: 'Active', count: ordersForTab('active').length },
  { key: 'pending', label: 'Pending', count: ordersForTab('pending').length },
  { key: 'accepted', label: 'Accepted', count: ordersForTab('accepted').length },
  { key: 'preparing', label: 'Preparing', count: ordersForTab('preparing').length },
  { key: 'ready', label: 'Ready', count: ordersForTab('ready').length },
  { key: 'collected', label: 'Collected', count: ordersForTab('collected').length },
  { key: 'declined', label: 'Declined', count: ordersForTab('declined').length },
])

const visibleOrders = computed(() => {
  const q = searchTerm.value.trim().toLowerCase().replace(/^#/, '')
  const base = ordersForTab(activeTab.value)
  const filtered = q
    ? base.filter(
        (o) =>
          String(o.id).includes(q) || o.pickupName.toLowerCase().includes(q),
      )
    : base

  return [...filtered].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  )
})

const selectedOrder = computed<Order | null>(() => {
  if (selectedOrderId.value === null) return null
  return staffOrders.orders.find((o) => o.id === selectedOrderId.value) ?? null
})

const latestNewOrder = computed<Order | null>(() => {
  const id = staffOrders.newOrderIds[staffOrders.newOrderIds.length - 1]
  if (id === undefined) return null
  return staffOrders.orders.find((o) => o.id === id) ?? null
})

const clockTime = computed(() =>
  now.value.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
)

const clockDate = computed(() =>
  now.value.toLocaleDateString([], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }),
)

const lastUpdatedLabel = computed(() => {
  if (!staffOrders.lastUpdatedAt) return 'Not yet refreshed'
  return `Last updated ${staffOrders.lastUpdatedAt.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })}`
})

const queueHeading = computed(() => {
  const current = tabs.value.find((t) => t.key === activeTab.value)
  return `${visibleOrders.value.length} ${current?.label.toLowerCase() ?? ''} ${
    visibleOrders.value.length === 1 ? 'order' : 'orders'
  }`
})

function selectOrder(orderId: number) {
  actionError.value = null
  selectedOrderId.value = orderId
}

function viewNewOrder(orderId: number) {
  activeTab.value = 'active'
  selectedOrderId.value = orderId
  staffOrders.dismissNewOrder(orderId)
}

async function handleStatusTransition(orderId: number, nextStatus: OrderStatus) {
  actionError.value = null
  try {
    await staffOrders.updateStatus(orderId, nextStatus)
  } catch (err: unknown) {
    if (err instanceof StaffOrderConflictError) {
      await staffOrders.fetch({ silent: true })
      actionError.value = 'This order was already updated.'
    } else {
      actionError.value = 'Could not update order status. Please try again.'
    }
  }
}

async function handleAdvance(orderId: number) {
  const target = staffOrders.orders.find((o) => o.id === orderId)
  if (!target) return
  const action = nextActionFor(target.status)
  if (!action?.nextStatus) return
  await handleStatusTransition(orderId, action.nextStatus)
}

async function handleAccept(orderId: number) {
  await handleStatusTransition(orderId, 'accepted')
}

async function handleDecline(orderId: number, reason: string) {
  actionError.value = null
  try {
    await staffOrders.decline(orderId, reason)
  } catch (err: unknown) {
    if (err instanceof StaffOrderConflictError) {
      await staffOrders.fetch({ silent: true })
      actionError.value = 'This order was already updated.'
    } else {
      actionError.value = err instanceof Error ? err.message : 'Could not decline order.'
    }
  }
}

onMounted(async () => {
  await staffOrders.fetch()
  if (selectedOrderId.value === null && visibleOrders.value.length) {
    selectedOrderId.value = visibleOrders.value[0]!.id
  }
  staffOrders.startPolling()
})

onUnmounted(() => {
  staffOrders.stopPolling()
})
</script>

<template>
  <DefaultLayout>
    <template v-if="auth.role === 'admin'" #sub-nav>
      <SubNav :links="ADMIN_LINKS" />
    </template>

    <main class="page">
      <header class="top">
        <div>
          <h1 class="heading">Pickup order queue</h1>
          <p class="tagline">One counter. Every bowl in order.</p>
        </div>

        <div class="live-clock" aria-label="Current counter time">
          <div class="clock-time">{{ clockTime }}</div>
          <div class="clock-date">{{ clockDate }}</div>
        </div>
      </header>

      <InlineAlert v-if="staffOrders.refreshError">
        <span>{{ staffOrders.refreshError }}</span>
        <button type="button" class="inline-retry" @click="staffOrders.fetch()">Try again</button>
      </InlineAlert>

      <section class="toolbar" aria-label="Queue controls">
        <div v-if="latestNewOrder" class="new-banner" role="status">
          <div class="banner-text">
            <strong>
              New order #{{ latestNewOrder.id }} · {{ latestNewOrder.pickupName }} ·
              {{ latestNewOrder.bowlCount === 1 ? '1 bowl' : `${latestNewOrder.bowlCount} bowls` }}
            </strong>
            <span class="banner-sub">Pending staff acceptance</span>
          </div>
          <div class="banner-actions">
            <button type="button" class="banner-btn" @click="viewNewOrder(latestNewOrder.id)">
              View order
            </button>
            <button
              type="button"
              class="banner-dismiss"
              aria-label="Dismiss new order banner"
              @click="staffOrders.dismissNewOrder(latestNewOrder.id)"
            >
              Dismiss
            </button>
          </div>
        </div>

        <div class="toolbar-controls">
          <SearchField
            v-model="searchTerm"
            label="Find by order number or customer"
            placeholder="e.g. 1045 or Sokha"
          />

          <div class="refresh-wrap">
            <span class="last-updated">{{ lastUpdatedLabel }}</span>
            <button
              type="button"
              class="refresh-btn"
              :disabled="staffOrders.isRefreshing"
              @click="staffOrders.fetch()"
            >
              {{ staffOrders.isRefreshing ? 'Refreshing…' : 'Refresh' }}
            </button>
          </div>
        </div>
      </section>

      <TabBar v-model="activeTab" :tabs="tabs" />

      <div class="layout">
        <div class="main-content">
          <OrderQueueTable
            :orders="visibleOrders"
            :selected-id="selectedOrderId"
            :busy-ids="staffOrders.busyIds"
            :now="now"
            :heading="queueHeading"
            empty-message="No orders match this filter right now."
            @select="selectOrder"
            @advance="handleAdvance"
          />

          <p class="legend">
            Pending → Accepted → Preparing → Ready for pickup → Collected
          </p>
        </div>

        <div class="side">
          <OrderDetailPanel
            :order="selectedOrder"
            :busy="selectedOrder ? Boolean(staffOrders.busyIds[selectedOrder.id]) : false"
            :error="actionError"
            @accept="handleAccept"
            @decline="handleDecline"
            @advance="handleAdvance"
          />
        </div>
      </div>
    </main>
  </DefaultLayout>
</template>

<style scoped>
.page {
  width: 100%;
  max-width: 100rem;
  margin-inline: auto;
  padding: 1.5rem clamp(1rem, 2.5vw, 2.5rem) 3rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.top {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 1rem;
}

.heading {
  margin: 0;
  font-family: var(--font-heading);
  font-size: clamp(2rem, 3.2vw, 2.6rem);
  text-transform: uppercase;
  color: var(--color-text, #1e1e1e);
}

.tagline {
  margin: 0.15rem 0 0;
  color: var(--color-border-strong, #767676);
}

.live-clock {
  text-align: right;
}

.clock-time {
  font-size: 1.35rem;
  font-weight: 700;
  color: var(--color-text, #1e1e1e);
}

.clock-date {
  font-size: 0.85rem;
  color: var(--color-border-strong, #767676);
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.25rem;
  background: var(--color-surface, #faf6f3);
  border: 1px solid #e2ddd8;
  border-radius: var(--radius, 0.75rem);
}

.new-banner {
  flex: 1 1 22rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem 1rem;
  background: var(--color-error-bg, #fdecea);
  border: 1px solid color-mix(in srgb, var(--color-primary, #c70039), transparent 65%);
  border-radius: 0.5rem;
}

.banner-text {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  font-size: 0.9rem;
  color: var(--color-primary-dark, #900c3f);
}

.banner-sub {
  font-size: 0.8rem;
  color: var(--color-text-secondary, #363636);
}

.banner-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
}

.banner-btn,
.refresh-btn,
.inline-retry {
  padding: 0.42rem 0.85rem;
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-primary, #c70039);
  background: var(--color-bg, #fff);
  border: 1px solid #d7d0c9;
  border-radius: 0.45rem;
  cursor: pointer;
}

.banner-dismiss {
  padding: 0.3rem 0.5rem;
  font: inherit;
  font-size: 0.8rem;
  color: var(--color-border-strong, #767676);
  background: none;
  border: 0;
  cursor: pointer;
  text-decoration: underline;
}

.toolbar-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 1rem;
  margin-left: auto;
}

.refresh-wrap {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.3rem;
}

.last-updated {
  font-size: 0.78rem;
  color: var(--color-border-strong, #767676);
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 24rem;
  gap: 1.5rem;
  align-items: start;
}

.main-content {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.legend {
  margin: 0;
  font-size: 0.82rem;
  color: var(--color-border-strong, #767676);
}

.side {
  position: sticky;
  top: 1rem;
}

@media (max-width: 68rem) {
  .layout {
    grid-template-columns: 1fr;
  }

  .side {
    position: static;
  }
}

@media (max-width: 40rem) {
  .live-clock {
    text-align: left;
  }

  .toolbar-controls {
    margin-left: 0;
    width: 100%;
  }

  .refresh-wrap {
    align-items: flex-start;
  }
}
</style>
