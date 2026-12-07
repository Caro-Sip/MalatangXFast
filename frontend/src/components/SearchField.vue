<script setup lang="ts">
withDefaults(
  defineProps<{
    modelValue: string
    placeholder?: string
    label?: string
  }>(),
  { placeholder: 'Search…', label: 'Search' },
)

defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<template>
  <label class="search-field">
    <span class="search-label">{{ label }}</span>
    <span class="input-wrap">
      <svg
        class="search-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <input
        type="search"
        class="input search-input"
        :value="modelValue"
        :placeholder="placeholder"
        @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      />
    </span>
  </label>
</template>

<style scoped>
.search-field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.search-label {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--color-text, #1e1e1e);
}

.input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 0.75rem;
  width: 1rem;
  height: 1rem;
  color: var(--color-border-strong, #767676);
  pointer-events: none;
}

.search-input {
  padding: 0.48rem 0.75rem 0.48rem 2.2rem;
  font-size: 0.9rem;
  border-width: 1px;
  border-color: #d7d0c9;
}
</style>
