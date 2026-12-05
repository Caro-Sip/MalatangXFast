<script setup lang="ts">
defineProps<{
  title?: string
  text: string
  subtext?: string
}>()
</script>

<template>
  <section class="notice-box" role="note">
    <p v-if="title" class="notice-title">{{ title }}</p>
    <p class="notice-text">{{ text }}</p>
    <p v-if="subtext" class="notice-subtext">{{ subtext }}</p>
  </section>
</template>

<style scoped>
.notice-box {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 1rem 1.25rem;
  background: var(--color-warning-bg, #fff4d6);
  border: 1px solid color-mix(in srgb, var(--color-border, #d5b336), transparent 35%);
  border-radius: var(--radius, 0.75rem);
  color: var(--color-text, #1e1e1e);
}

.notice-title {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-primary, #c70039);
}

.notice-text {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: var(--color-text, #1e1e1e);
}

.notice-subtext {
  margin: 0;
  font-size: 0.9rem;
  color: var(--color-text-secondary, #363636);
}
</style>
