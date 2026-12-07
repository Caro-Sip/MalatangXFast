<script setup lang="ts">
import type { BadgeTone } from '@/utils/orderStatus'

withDefaults(
  defineProps<{
    label: string
    tone?: BadgeTone
  }>(),
  { tone: 'neutral' },
)
</script>

<template>
  <span class="status-badge" :class="`tone-${tone}`">{{ label }}</span>
</template>

<style scoped>
.status-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.2rem 0.65rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 700;
  line-height: 1.3;
  white-space: nowrap;
}

.tone-neutral {
  background: #f0ece8;
  color: var(--color-text, #1e1e1e);
}

.tone-info {
  background: #e6f0fa;
  color: #1a4e8a;
}

.tone-warning {
  background: var(--color-warning-bg, #fff4d6);
  color: var(--color-warning, #8a5a00);
}

.tone-success {
  background: var(--color-success-bg, #e8f5ec);
  color: var(--color-success, #1b6e3c);
}

.tone-danger {
  background: var(--color-error-bg, #fdecea);
  color: var(--color-error, #b3261e);
}
</style>
