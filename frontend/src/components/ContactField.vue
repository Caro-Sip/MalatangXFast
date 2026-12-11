<script setup lang="ts">
defineProps<{
  label: string
  value: string
  subValue?: string
}>()
</script>

<template>
  <div class="contact-field">
    <span class="field-label">{{ label }}</span>
    <span class="field-value">{{ value }}</span>
    <span v-if="subValue" class="field-sub">{{ subValue }}</span>
  </div>
</template>

<style scoped>
.contact-field {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.field-label {
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-primary, #c70039);
}

.field-value {
  font-size: 1rem;
  color: var(--color-text, #1e1e1e);
  word-break: break-word;
}

.field-sub {
  font-size: 0.875rem;
  color: var(--color-border-strong, #767676);
}
</style>
