<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import type { Order } from '@/types'
import { useAuthStore } from '@/stores/auth'
import { useOrderDraftStore } from '@/stores/orderDraftStore'
import { OrderSubmitError, useOrdersStore } from '@/stores/ordersStore'
import { formatPrice } from '@/utils/formatPrice'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import BackLink from '@/components/BackLink.vue'
import OrderProgress from '@/components/OrderProgress.vue'
import PickupInfoCard from '@/components/PickupInfoCard.vue'
import PickupDetailsCard from '@/components/PickupDetailsCard.vue'
import AllergyNotice from '@/components/AllergyNotice.vue'
import OrderSummaryCard from '@/components/OrderSummaryCard.vue'
import InlineAlert from '@/components/InlineAlert.vue'
import BaseButton from '@/components/BaseButton.vue'

const SUBMIT_TIMEOUT_MS = 15_000
const PROGRESS_STEPS = ['Review', 'Submit', 'Staff acceptance']

interface SubmitBanner {
  message: string
  actionLabel?: string
  actionTo?: string
}

const router = useRouter()
const auth = useAuthStore()
const draft = useOrderDraftStore()
const orders = useOrdersStore()

const isSubmitting = ref(false)
const submitBanner = ref<SubmitBanner | null>(null)
const submittedOrder = ref<Order | null>(null)

const pickupContact = computed(() => ({
  name: auth.user?.name ?? 'Guest customer',
  email: auth.user?.email ?? 'guest@example.com',
  phone: auth.user?.phone ?? 'No phone on file',
  customerId: typeof auth.user?.id === 'number' ? auth.user.id : null,
}))

onMounted(() => {
  if (!draft.canReview && !submittedOrder.value) {
    router.replace('/build')
  }
})

function mapSubmitError(err: unknown): SubmitBanner {
  if (err instanceof OrderSubmitError) {
    if (err.code === 'ingredient_unavailable') {
      const name = err.ingredientName ?? 'An ingredient'
      return {
        message: `${name} is no longer available. Go back and change your order.`,
        actionLabel: 'Back to bowls',
        actionTo: '/build',
      }
    }
    if (err.code === 'order_already_pending') {
      return {
        message: 'You already have an order waiting for staff.',
        actionLabel: 'View current order',
        actionTo: err.orderId ? `/orders/${err.orderId}` : '/build',
      }
    }
    if (err.status >= 400 && err.status < 500) {
      return {
        message: 'Check your bowls and try again.',
      }
    }
  }

  return {
    message: "We couldn't confirm your order. Check your current order before trying again.",
    actionLabel: orders.latestOrderId ? 'Check current order' : undefined,
    actionTo: orders.latestOrderId ? `/orders/${orders.latestOrderId}` : undefined,
  }
}

async function placeOrder() {
  if (!draft.canReview || isSubmitting.value) return

  isSubmitting.value = true
  submitBanner.value = null

  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error('Request timed out'))
      }, SUBMIT_TIMEOUT_MS)
    })

    const order = await Promise.race([
      orders.submit(draft.toCreateOrderPayload(), pickupContact.value),
      timeoutPromise,
    ])

    draft.reset()

    if (router.hasRoute('order-status')) {
      await router.replace({ name: 'order-status', params: { id: order.id } })
    } else {
      submittedOrder.value = order
    }
  } catch (err: unknown) {
    submitBanner.value = mapSubmitError(err)
  } finally {
    if (timer !== undefined) clearTimeout(timer)
    isSubmitting.value = false
  }
}
</script>

<template>
  <DefaultLayout>
    <main class="page">
      <template v-if="submittedOrder">
        <section class="confirmed-card" aria-label="Order submitted">
          <p class="eyebrow">Order #{{ submittedOrder.id }} · Sent to counter</p>
          <h1 class="confirmed-title">Your order is waiting for staff acceptance.</h1>
          <p class="confirmed-meta">
            {{ submittedOrder.bowlCount }}
            {{ submittedOrder.bowlCount === 1 ? 'bowl' : 'bowls' }} ·
            {{ submittedOrder.cutlery ? 'With cutlery' : 'No cutlery' }} · Total due at pickup:
            <strong>{{ formatPrice(submittedOrder.totalPrice) }}</strong>
          </p>
          <p class="confirmed-note">
            Pickup for {{ submittedOrder.pickupName }} ({{ submittedOrder.pickupEmail }}). No
            payment has been taken.
          </p>
          <div class="confirmed-actions">
            <BaseButton to="/build">Build another order</BaseButton>
          </div>
        </section>
      </template>

      <template v-else>
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <BackLink
            to="/build"
            :label="draft.bowlCount === 1 ? 'Back to bowl' : 'Back to bowls'"
          />
          <span class="sep" aria-hidden="true">/</span>
          <span class="crumb-current">Review pickup order</span>
        </nav>

        <header class="top">
          <h1 class="heading">One last look. Then let's cook.</h1>
          <OrderProgress :steps="PROGRESS_STEPS" :current-step="isSubmitting ? 1 : 0" />
        </header>

        <div class="layout">
          <div class="main-content">
            <InlineAlert v-if="submitBanner">
              <span>{{ submitBanner.message }}</span>
              <RouterLink
                v-if="submitBanner.actionLabel && submitBanner.actionTo"
                :to="submitBanner.actionTo"
                class="alert-link"
              >
                {{ submitBanner.actionLabel }}
              </RouterLink>
            </InlineAlert>

            <PickupInfoCard
              location-name="MalatangXFast · Main counter"
              address="Counter pickup · Phnom Penh"
              subtitle="Next-available counter pickup · Pay at pickup"
              note="No scheduled time selected. Preparation begins only after staff accepts your order."
            />

            <PickupDetailsCard
              :name="pickupContact.name"
              :email="pickupContact.email"
              :phone="pickupContact.phone"
              :cutlery="draft.cutlery"
              @update:cutlery="draft.setCutlery"
            />

            <AllergyNotice :allergens="draft.allergens" />
          </div>

          <div class="side">
            <OrderSummaryCard
              :bowls="draft.bowlSummaries"
              :total="draft.total"
              :loading="isSubmitting"
              :disabled="!draft.canReview || isSubmitting"
              @place-order="placeOrder"
            />
          </div>
        </div>
      </template>
    </main>
  </DefaultLayout>
</template>

<style scoped>
.page {
  width: 100%;
  max-width: var(--max-width, 75rem);
  margin-inline: auto;
  padding: 1.5rem clamp(1rem, 2.5vw, 2.5rem) 3rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}

.sep {
  color: var(--color-border-strong, #767676);
}

.crumb-current {
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-primary, #c70039);
}

.top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 1rem;
}

.heading {
  margin: 0;
  font-family: var(--font-heading);
  font-size: clamp(1.9rem, 3.2vw, 2.6rem);
  text-transform: uppercase;
  color: var(--color-text, #1e1e1e);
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

.alert-link {
  color: inherit;
  font-weight: 700;
  text-decoration: underline;
  flex-shrink: 0;
}

.confirmed-card {
  max-width: 42rem;
  margin: 2rem auto;
  padding: 2rem;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  background: var(--color-surface, #faf6f3);
  border: 1px solid #e2ddd8;
  border-radius: var(--radius, 0.75rem);
}

.eyebrow {
  margin: 0;
  font-size: 0.85rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-success, #1b6e3c);
}

.confirmed-title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 2rem;
  text-transform: uppercase;
  color: var(--color-text, #1e1e1e);
}

.confirmed-meta,
.confirmed-note {
  margin: 0;
  color: var(--color-text-secondary, #363636);
}

.confirmed-actions {
  margin-top: 0.5rem;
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
