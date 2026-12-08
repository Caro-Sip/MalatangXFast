<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import type { Ingredient, IngredientCategory } from '@/types'
import { CATEGORY_LABELS, INGREDIENT_CATEGORIES } from '@/constants'
import InlineAlert from './InlineAlert.vue'
import BaseButton from './BaseButton.vue'

export interface IngredientFormValues {
  name: string
  category: IngredientCategory
  price: number
  portionLabel: string
  allergens: string[]
  stockQuantity: number
  isAvailable: boolean
}

const props = defineProps<{
  open: boolean
  ingredient: Ingredient | null
  loading?: boolean
  error?: string | null
}>()

const emit = defineEmits<{
  save: [values: IngredientFormValues]
  cancel: []
}>()

const form = reactive({
  name: '',
  category: 'veg' as IngredientCategory,
  price: '0.50',
  portionLabel: '',
  allergensText: '',
  stockQuantity: '50',
  isAvailable: true,
})

const fieldErrors = ref<{ name?: string; price?: string; stockQuantity?: string }>({})

watch(
  () => [props.open, props.ingredient] as const,
  ([isOpen, ing]) => {
    if (!isOpen) return
    fieldErrors.value = {}
    if (ing) {
      form.name = ing.name
      form.category = ing.category ?? 'veg'
      form.price = ing.price.toFixed(2)
      form.portionLabel = ing.portionLabel ?? ''
      form.allergensText = ing.allergens.join(', ')
      form.stockQuantity = String(ing.stockQuantity ?? 0)
      form.isAvailable = ing.isAvailable
    } else {
      form.name = ''
      form.category = 'veg'
      form.price = '0.50'
      form.portionLabel = ''
      form.allergensText = ''
      form.stockQuantity = '50'
      form.isAvailable = true
    }
  },
  { immediate: true },
)

function handleSubmit() {
  const errors: { name?: string; price?: string; stockQuantity?: string } = {}
  const trimmedName = form.name.trim()
  const parsedPrice = Number(form.price)
  const parsedStock = Number(form.stockQuantity)

  if (!trimmedName) {
    errors.name = 'Name is required.'
  }
  if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
    errors.price = 'Enter a price of 0.00 or higher.'
  }
  if (!Number.isInteger(parsedStock) || parsedStock < 0) {
    errors.stockQuantity = 'Stock must be a whole number (0 or higher).'
  }

  fieldErrors.value = errors
  if (Object.keys(errors).length > 0 || props.loading) return

  const allergens = [
    ...new Set(
      form.allergensText
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    ),
  ]

  emit('save', {
    name: trimmedName,
    category: form.category,
    price: Math.round(parsedPrice * 100) / 100,
    portionLabel: form.portionLabel.trim(),
    allergens,
    stockQuantity: parsedStock,
    isAvailable: form.isAvailable,
  })
}
</script>

<template>
  <div v-if="open" class="modal-backdrop" @click.self="$emit('cancel')">
    <section
      class="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ingredient-modal-title"
    >
      <header class="modal-head">
        <h2 id="ingredient-modal-title" class="modal-title">
          {{ ingredient ? `Edit ${ingredient.name}` : 'Add ingredient' }}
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

      <form class="modal-form" @submit.prevent="handleSubmit">
        <label class="field">
          <span class="label">Name</span>
          <input
            v-model="form.name"
            type="text"
            class="input"
            placeholder="e.g. Lotus root"
            :aria-invalid="fieldErrors.name ? 'true' : undefined"
          />
          <span v-if="fieldErrors.name" class="error">{{ fieldErrors.name }}</span>
        </label>

        <div class="row-2">
          <label class="field">
            <span class="label">Category</span>
            <select v-model="form.category" class="input">
              <option v-for="cat in INGREDIENT_CATEGORIES" :key="cat" :value="cat">
                {{ CATEGORY_LABELS[cat] }}
              </option>
            </select>
          </label>

          <label class="field">
            <span class="label">Price per portion (USD)</span>
            <input
              v-model="form.price"
              type="number"
              min="0"
              step="0.05"
              class="input"
              :aria-invalid="fieldErrors.price ? 'true' : undefined"
            />
            <span v-if="fieldErrors.price" class="error">{{ fieldErrors.price }}</span>
          </label>
        </div>

        <div class="row-2">
          <label class="field">
            <span class="label">Portion label</span>
            <input
              v-model="form.portionLabel"
              type="text"
              class="input"
              placeholder="e.g. 60 g or 1 scoop"
            />
          </label>

          <label class="field">
            <span class="label">Stock quantity</span>
            <input
              v-model="form.stockQuantity"
              type="number"
              min="0"
              step="1"
              class="input"
              :aria-invalid="fieldErrors.stockQuantity ? 'true' : undefined"
            />
            <span v-if="fieldErrors.stockQuantity" class="error">
              {{ fieldErrors.stockQuantity }}
            </span>
          </label>
        </div>

        <label class="field">
          <span class="label">Allergens (comma-separated)</span>
          <input
            v-model="form.allergensText"
            type="text"
            class="input"
            placeholder="e.g. soy, wheat"
          />
        </label>

        <label class="checkbox-row">
          <input v-model="form.isAvailable" type="checkbox" />
          <span>Available for customer ordering</span>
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
            {{ ingredient ? 'Save changes' : 'Create ingredient' }}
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

.checkbox-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--color-text, #1e1e1e);
  cursor: pointer;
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
