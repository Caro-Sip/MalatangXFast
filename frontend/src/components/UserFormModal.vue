<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import type { User, UserRole } from '@/types'
import InlineAlert from './InlineAlert.vue'
import BaseButton from './BaseButton.vue'

export interface UserFormValues {
  name: string
  email: string
  phone: string
  role: UserRole
  password?: string
}

const props = defineProps<{
  open: boolean
  user: User | null
  loading?: boolean
  error?: string | null
  serverFieldErrors?: { email?: string }
}>()

const emit = defineEmits<{
  save: [values: UserFormValues]
  cancel: []
}>()

const ROLES: Array<{ value: UserRole; label: string }> = [
  { value: 'customer', label: 'Customer' },
  { value: 'staff', label: 'Staff' },
  { value: 'admin', label: 'Admin' },
]

const form = reactive({
  name: '',
  email: '',
  phone: '',
  role: 'customer' as UserRole,
  password: '',
})

const fieldErrors = ref<{
  name?: string
  email?: string
  phone?: string
  password?: string
}>({})

watch(
  () => [props.open, props.user] as const,
  ([isOpen, target]) => {
    if (!isOpen) return
    fieldErrors.value = {}
    if (target) {
      form.name = target.name
      form.email = target.email
      form.phone = target.phone
      form.role = target.role
      form.password = ''
    } else {
      form.name = ''
      form.email = ''
      form.phone = ''
      form.role = 'customer'
      form.password = ''
    }
  },
  { immediate: true },
)

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function handleSubmit() {
  const errors: { name?: string; email?: string; phone?: string; password?: string } = {}
  const name = form.name.trim()
  const email = form.email.trim()
  const phone = form.phone.trim()
  const password = form.password

  if (!name) errors.name = 'Name is required.'
  if (!email) errors.email = 'Email is required.'
  else if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.'
  if (!phone) errors.phone = 'Phone is required.'

  if (!props.user) {
    if (password.length < 8) errors.password = 'Password must be at least 8 characters.'
  } else if (password.length > 0 && password.length < 8) {
    errors.password = 'New password must be at least 8 characters.'
  }

  fieldErrors.value = errors
  if (Object.keys(errors).length > 0 || props.loading) return

  emit('save', {
    name,
    email,
    phone,
    role: form.role,
    ...(password ? { password } : {}),
  })
}
</script>

<template>
  <div v-if="open" class="modal-backdrop" @click.self="$emit('cancel')">
    <section
      class="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-modal-title"
    >
      <header class="modal-head">
        <h2 id="user-modal-title" class="modal-title">
          {{ user ? `Edit ${user.name}` : 'Add user' }}
        </h2>
        <button
          type="button"
          class="close-btn"
          aria-label="Close modal"
          @click="$emit('cancel')"
        >
          ×
        </button>
      </header>

      <InlineAlert v-if="error" :message="error" />

      <form class="modal-form" novalidate @submit.prevent="handleSubmit">
        <label class="field">
          <span class="label">Name</span>
          <input
            v-model="form.name"
            type="text"
            class="input"
            placeholder="e.g. Sokha Chan"
            :aria-invalid="fieldErrors.name ? 'true' : undefined"
          />
          <span v-if="fieldErrors.name" class="error">{{ fieldErrors.name }}</span>
        </label>

        <label class="field">
          <span class="label">Email</span>
          <input
            v-model="form.email"
            type="email"
            class="input"
            placeholder="name@example.com"
            :aria-invalid="fieldErrors.email || serverFieldErrors?.email ? 'true' : undefined"
          />
          <span v-if="fieldErrors.email || serverFieldErrors?.email" class="error">
            {{ fieldErrors.email ?? serverFieldErrors?.email }}
          </span>
        </label>

        <div class="row-2">
          <label class="field">
            <span class="label">Phone</span>
            <input
              v-model="form.phone"
              type="tel"
              class="input"
              placeholder="012-345-678"
              :aria-invalid="fieldErrors.phone ? 'true' : undefined"
            />
            <span v-if="fieldErrors.phone" class="error">{{ fieldErrors.phone }}</span>
          </label>

          <label class="field">
            <span class="label">Role</span>
            <select v-model="form.role" class="input">
              <option v-for="r in ROLES" :key="r.value" :value="r.value">
                {{ r.label }}
              </option>
            </select>
          </label>
        </div>

        <label class="field">
          <span class="label">{{ user ? 'Set new password (optional)' : 'Password' }}</span>
          <input
            v-model="form.password"
            type="password"
            class="input"
            :placeholder="user ? 'Leave blank to keep current password' : 'Minimum 8 characters'"
            :aria-invalid="fieldErrors.password ? 'true' : undefined"
          />
          <span v-if="fieldErrors.password" class="error">{{ fieldErrors.password }}</span>
        </label>

        <footer class="modal-actions">
          <button
            type="button"
            class="cancel-btn"
            :disabled="loading"
            @click="$emit('cancel')"
          >
            Cancel
          </button>
          <BaseButton type="submit" :loading="loading">
            {{ user ? 'Save changes' : 'Create user' }}
          </BaseButton>
        </footer>
      </form>
    </section>
  </div>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  padding: 1rem;
  background: rgb(0 0 0 / 0.55);
}

.modal {
  width: 100%;
  max-width: 34rem;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  background: var(--color-bg, #fff);
  border-radius: var(--radius, 0.75rem);
  box-shadow: 0 12px 32px rgb(0 0 0 / 0.25);
}

.modal-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}

.modal-title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 1.6rem;
  text-transform: uppercase;
  color: var(--color-text, #1e1e1e);
}

.close-btn {
  border: 0;
  background: none;
  font-size: 1.6rem;
  line-height: 1;
  color: var(--color-border-strong, #767676);
  cursor: pointer;
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.row-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.label {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--color-text, #1e1e1e);
}

.field .input {
  padding: 0.5rem 0.7rem;
  font-size: 0.95rem;
  border-width: 1px;
}

.error {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-error, #b3261e);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.25rem;
}

.cancel-btn {
  padding: var(--space-sm, 0.75rem) 1.1rem;
  font: inherit;
  font-weight: 600;
  color: var(--color-text, #1e1e1e);
  background: var(--color-bg, #fff);
  border: 1px solid #d7d0c9;
  border-radius: var(--radius, 0.75rem);
  cursor: pointer;
}

@media (max-width: 36rem) {
  .row-2 {
    grid-template-columns: 1fr;
  }
}
</style>
