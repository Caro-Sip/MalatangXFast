<script setup lang="ts">
import { computed } from 'vue'
import { defaultRouteFor, useAuthStore } from '@/stores/auth'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import BaseButton from '@/components/BaseButton.vue'

export type ErrorKind = 'not-found' | 'forbidden' | 'generic'

const props = withDefaults(
  defineProps<{
    kind?: ErrorKind
    embedded?: boolean
  }>(),
  { kind: 'not-found', embedded: false },
)

const emit = defineEmits<{
  retry: []
}>()

const auth = useAuthStore()

const ERROR_CONTENT: Record<
  ErrorKind,
  { code: string; title: string; message: string; ctaLabel: string }
> = {
  'not-found': {
    code: '404',
    title: "We couldn't find that page",
    message: "The page or order you're looking for doesn't exist or isn't available.",
    ctaLabel: 'Go home',
  },
  forbidden: {
    code: '403',
    title: "You don't have access to this page",
    message: "Your account role doesn't have permission to view this screen.",
    ctaLabel: 'Go to my home',
  },
  generic: {
    code: '500',
    title: 'Something went wrong',
    message: 'An unexpected error occurred. Please try again.',
    ctaLabel: 'Try again',
  },
}

const content = computed(() => ERROR_CONTENT[props.kind])
const homeTarget = computed(() => (auth.isAuthenticated ? defaultRouteFor(auth.role) : '/'))
</script>

<template>
  <main v-if="embedded" class="error-page">
    <section class="error-card" aria-labelledby="error-title">
      <p class="error-code">{{ content.code }}</p>
      <h1 id="error-title" class="error-title">{{ content.title }}</h1>
      <p class="error-message">{{ content.message }}</p>
      <div class="error-actions">
        <BaseButton v-if="kind === 'generic'" @click="emit('retry')">
          {{ content.ctaLabel }}
        </BaseButton>
        <BaseButton v-else :to="homeTarget">
          {{ content.ctaLabel }}
        </BaseButton>
      </div>
    </section>
  </main>

  <DefaultLayout v-else>
    <main class="error-page">
      <section class="error-card" aria-labelledby="error-title">
        <p class="error-code">{{ content.code }}</p>
        <h1 id="error-title" class="error-title">{{ content.title }}</h1>
        <p class="error-message">{{ content.message }}</p>
        <div class="error-actions">
          <BaseButton v-if="kind === 'generic'" @click="emit('retry')">
            {{ content.ctaLabel }}
          </BaseButton>
          <BaseButton v-else :to="homeTarget">
            {{ content.ctaLabel }}
          </BaseButton>
        </div>
      </section>
    </main>
  </DefaultLayout>
</template>

<style scoped>
.error-page {
  flex: 1;
  display: grid;
  place-items: center;
  padding: 3rem 1rem;
}

.error-card {
  width: 100%;
  max-width: 34rem;
  padding: 2.5rem 2rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 0.75rem;
  background: var(--color-surface, #faf6f3);
  border: 1px solid #e2ddd8;
  border-radius: var(--radius, 0.75rem);
}

.error-code {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 3rem;
  line-height: 1;
  color: var(--color-primary, #c70039);
}

.error-title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: clamp(1.6rem, 3vw, 2.1rem);
  text-transform: uppercase;
  color: var(--color-text, #1e1e1e);
}

.error-message {
  margin: 0;
  color: var(--color-text-secondary, #363636);
}

.error-actions {
  margin-top: 0.75rem;
}
</style>
