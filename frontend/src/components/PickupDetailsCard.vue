<script setup lang="ts">
import ContactField from './ContactField.vue'

defineProps<{
  name: string
  email: string
  phone?: string
  cutlery: boolean
}>()

defineEmits<{
  'update:cutlery': [value: boolean]
}>()
</script>

<template>
  <section class="details-card" aria-label="Customer pickup contact">
    <h2 class="card-title">Who's picking up?</h2>

    <div class="contact-grid">
      <ContactField label="Name" :value="name" />
      <ContactField label="Contact" :value="email" :sub-value="phone" />
    </div>

    <hr class="divider" />

    <label class="cutlery-row">
      <span class="cutlery-status">{{ cutlery ? 'Cutlery requested' : 'No cutlery requested' }}</span>
      <span class="cutlery-control">
        <input
          type="checkbox"
          :checked="cutlery"
          @change="$emit('update:cutlery', ($event.target as HTMLInputElement).checked)"
        />
        <span>Include cutlery</span>
      </span>
    </label>
  </section>
</template>

<style scoped>
.details-card {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem;
  background: var(--color-bg, #fff);
  border: 1px solid #e2ddd8;
  border-radius: var(--radius, 0.75rem);
}

.card-title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 1.5rem;
  text-transform: uppercase;
  color: var(--color-text, #1e1e1e);
}

.contact-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.divider {
  width: 100%;
  border: 0;
  border-top: 1px solid #e2ddd8;
  margin: 0;
}

.cutlery-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  cursor: pointer;
}

.cutlery-status {
  font-weight: 600;
  color: var(--color-text, #1e1e1e);
}

.cutlery-control {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--color-primary, #c70039);
}

@media (max-width: 40rem) {
  .contact-grid {
    grid-template-columns: 1fr;
  }
}
</style>
