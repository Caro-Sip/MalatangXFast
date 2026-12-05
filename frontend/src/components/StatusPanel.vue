<script setup lang="ts">
import OrderProgress from './OrderProgress.vue'
import NoticeBox from './NoticeBox.vue'
import BaseButton from './BaseButton.vue'

withDefaults(
  defineProps<{
    variant?: 'default' | 'declined'
    eyebrow: string
    heading: string
    messages: string[]
    steps?: string[]
    currentStep?: number
    notice?: { title?: string; text: string; subtext?: string }
    actionLabel?: string
    secondaryActionLabel?: string
    paymentNote?: string
    footnote?: string
  }>(),
  { variant: 'default', currentStep: 0 },
)

defineEmits<{
  action: []
  'secondary-action': []
}>()
</script>

<template>
  <section class="status-panel" :class="{ 'is-declined': variant === 'declined' }">
    <p class="eyebrow">{{ eyebrow }}</p>
    <h2 class="heading">{{ heading }}</h2>

    <div class="messages">
      <p v-for="msg in messages" :key="msg" class="message">{{ msg }}</p>
    </div>

    <div v-if="steps?.length" class="progress-wrap">
      <OrderProgress :steps="steps" :current-step="currentStep" />
    </div>

    <NoticeBox
      v-if="notice"
      :title="notice.title"
      :text="notice.text"
      :subtext="notice.subtext"
    />

    <p v-if="paymentNote" class="payment-note">{{ paymentNote }}</p>

    <div v-if="actionLabel || secondaryActionLabel" class="actions">
      <BaseButton
        v-if="actionLabel"
        class="primary-action"
        @click="$emit('action')"
      >
        {{ actionLabel }}
      </BaseButton>
      <button
        v-if="secondaryActionLabel"
        type="button"
        class="secondary-btn"
        @click="$emit('secondary-action')"
      >
        {{ secondaryActionLabel }}
      </button>
    </div>

    <p v-if="footnote" class="footnote">{{ footnote }}</p>

    <slot name="footer" />
  </section>
</template>

<style scoped>
.status-panel {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  padding: 1.5rem;
  background: var(--color-bg, #fff);
  border: 1px solid #e2ddd8;
  border-radius: var(--radius, 0.75rem);
}

.eyebrow {
  margin: 0;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-primary, #c70039);
}

.heading {
  margin: 0;
  font-family: var(--font-heading);
  font-size: clamp(1.6rem, 2.8vw, 2.25rem);
  text-transform: uppercase;
  color: var(--color-text, #1e1e1e);
}

.messages {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.message,
.payment-note,
.footnote {
  margin: 0;
  font-size: 0.95rem;
  color: var(--color-text-secondary, #363636);
}

.progress-wrap {
  padding: 0.75rem 0;
  border-top: 1px solid #e2ddd8;
  border-bottom: 1px solid #e2ddd8;
}

.payment-note {
  font-weight: 600;
}

.footnote {
  font-size: 0.85rem;
  color: var(--color-border-strong, #767676);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.secondary-btn {
  padding: 0.6rem 1.1rem;
  font: inherit;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--color-primary, #c70039);
  background: var(--color-bg, #fff);
  border: 1px solid #d7d0c9;
  border-radius: var(--radius, 0.75rem);
  cursor: pointer;
}

.secondary-btn:hover {
  border-color: var(--color-primary, #c70039);
}

/* Declined theme matching docs/wireframes/Order declined.jpg */
.status-panel.is-declined {
  background: var(--color-primary-dark, #900c3f);
  border-color: var(--color-primary-dark, #900c3f);
  color: #fff;
}

.status-panel.is-declined .eyebrow {
  color: #fff;
}

.status-panel.is-declined .heading {
  color: var(--color-accent, #ffc300);
  font-size: clamp(2rem, 3.6vw, 2.75rem);
}

.status-panel.is-declined .message,
.status-panel.is-declined .payment-note {
  color: #fff;
}

.status-panel.is-declined .footnote {
  color: rgb(255 255 255 / 0.85);
}

.status-panel.is-declined :deep(.base-button.primary-action) {
  width: 100%;
  background: var(--color-accent, #ffc300);
  color: var(--color-text, #1e1e1e);
}

.status-panel.is-declined :deep(.base-button.primary-action:hover) {
  background: color-mix(in srgb, var(--color-accent, #ffc300), black 10%);
}
</style>
