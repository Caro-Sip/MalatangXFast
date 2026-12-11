<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  loading?: boolean
  error?: string | null
}>()

const emit = defineEmits<{
  submit: [reason: string]
  cancel: []
}>()

const reason = ref('')
const touched = ref(false)

function handleSubmit() {
  touched.value = true
  const trimmed = reason.value.trim()
  if (!trimmed || props.loading) return
  emit('submit', trimmed)
}
</script>

<template>
  <form class="decline-form" @submit.prevent="handleSubmit">
    <label class="field">
      <span class="field-label">Decline reason (shown to customer)</span>
      <textarea
        v-model="reason"
        class="input reason-input"
        rows="3"
        maxlength="500"
        placeholder="e.g. Fish balls sold out before prep."
        :aria-invalid="touched && !reason.trim() ? 'true' : undefined"
        @blur="touched = true"
      ></textarea>
    </label>

    <p v-if="touched && !reason.trim()" class="field-error">
      Please enter a reason for the customer.
    </p>
    <p v-else-if="error" class="field-error">{{ error }}</p>

    <div class="form-actions">
      <button type="button" class="cancel-btn" :disabled="loading" @click="$emit('cancel')">
        Cancel
      </button>
      <button type="submit" class="confirm-btn" :disabled="loading">
        {{ loading ? 'Declining…' : 'Confirm decline' }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.decline-form {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding: 0.9rem;
  background: var(--color-surface, #faf6f3);
  border: 1px solid #e2ddd8;
  border-radius: 0.5rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.field-label {
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--color-text, #1e1e1e);
}

.reason-input {
  padding: 0.5rem 0.65rem;
  font-size: 0.9rem;
  border-width: 1px;
  resize: vertical;
}

.field-error {
  margin: 0;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--color-error, #b3261e);
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}

.cancel-btn,
.confirm-btn {
  padding: 0.45rem 0.9rem;
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  border-radius: 0.45rem;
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

.confirm-btn:disabled,
.cancel-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
</style>
