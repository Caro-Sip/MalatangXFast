<script setup lang="ts">
withDefaults(
  defineProps<{
    open: boolean
    title: string
    message: string
    confirmLabel?: string
    loading?: boolean
  }>(),
  { confirmLabel: 'Confirm', loading: false },
)

defineEmits<{
  confirm: []
  cancel: []
}>()
</script>

<template>
  <div v-if="open" class="dialog-backdrop" @click.self="$emit('cancel')">
    <section
      class="dialog"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
    >
      <h2 id="confirm-dialog-title" class="dialog-title">{{ title }}</h2>
      <p id="confirm-dialog-message" class="dialog-message">{{ message }}</p>

      <footer class="dialog-actions">
        <button
          type="button"
          class="cancel-btn"
          :disabled="loading"
          @click="$emit('cancel')"
        >
          Cancel
        </button>
        <button
          type="button"
          class="confirm-btn"
          :disabled="loading"
          @click="$emit('confirm')"
        >
          {{ loading ? 'Working…' : confirmLabel }}
        </button>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.dialog-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 1rem;
  background: rgb(0 0 0 / 0.55);
}

.dialog {
  width: 100%;
  max-width: 28rem;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  background: var(--color-bg, #fff);
  border-radius: var(--radius, 0.75rem);
  box-shadow: 0 12px 32px rgb(0 0 0 / 0.25);
}

.dialog-title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 1.5rem;
  text-transform: uppercase;
  color: var(--color-text, #1e1e1e);
}

.dialog-message {
  margin: 0;
  font-size: 0.95rem;
  color: var(--color-text-secondary, #363636);
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.6rem;
  margin-top: 0.5rem;
}

.cancel-btn,
.confirm-btn {
  padding: 0.55rem 1rem;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  border-radius: 0.5rem;
  cursor: pointer;
}

.cancel-btn {
  background: var(--color-bg, #fff);
  color: var(--color-text, #1e1e1e);
  border: 1px solid #d7d0c9;
}

.confirm-btn {
  background: var(--color-error, #b3261e);
  color: #fff;
  border: 1px solid var(--color-error, #b3261e);
}

.cancel-btn:disabled,
.confirm-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
</style>
