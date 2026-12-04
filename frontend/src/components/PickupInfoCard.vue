<script setup lang="ts">
defineProps<{
  locationName: string
  address: string
  subtitle?: string
  note: string
}>()
</script>

<template>
  <section class="pickup-card" aria-label="Pickup details">
    <header class="card-head">
      <svg
        class="bag-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
        <path d="M3 6h18" />
        <path d="M16 10a4 4 0 0 1-8 0" />
      </svg>
      <h2 class="card-title">Pickup, your way</h2>
    </header>

    <p class="location">{{ locationName }}</p>
    <p class="meta">{{ address }}</p>
    <p v-if="subtitle" class="meta">{{ subtitle }}</p>
    <p class="note">{{ note }}</p>
  </section>
</template>

<style scoped>
.pickup-card {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 1.5rem;
  background: var(--color-bg, #fff);
  border: 1px solid #e2ddd8;
  border-radius: var(--radius, 0.75rem);
}

.card-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.25rem;
}

.bag-icon {
  width: 1.25rem;
  height: 1.25rem;
  color: var(--color-primary, #c70039);
  flex-shrink: 0;
}

.card-title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 1.5rem;
  text-transform: uppercase;
  color: var(--color-text, #1e1e1e);
}

.location {
  margin: 0;
  font-weight: 700;
  font-size: 1rem;
  color: var(--color-text, #1e1e1e);
}

.meta,
.note {
  margin: 0;
  font-size: 0.9rem;
  color: var(--color-border-strong, #767676);
}

.note {
  margin-top: 0.5rem;
}
</style>
