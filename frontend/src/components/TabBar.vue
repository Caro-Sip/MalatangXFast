<script setup lang="ts">
export interface TabItem {
  key: string
  label: string
  count?: number
}

defineProps<{
  tabs: TabItem[]
  modelValue: string
}>()

defineEmits<{
  'update:modelValue': [key: string]
}>()
</script>

<template>
  <div class="tab-bar" role="tablist">
    <button
      v-for="tab in tabs"
      :key="tab.key"
      type="button"
      role="tab"
      class="tab"
      :class="{ 'is-active': tab.key === modelValue }"
      :aria-selected="tab.key === modelValue"
      @click="$emit('update:modelValue', tab.key)"
    >
      <span>{{ tab.label }}</span>
      <span v-if="tab.count !== undefined" class="count">· {{ tab.count }}</span>
    </button>
  </div>
</template>

<style scoped>
.tab-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.tab {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.5rem 0.9rem;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-text, #1e1e1e);
  background: var(--color-bg, #fff);
  border: 1px solid #d7d0c9;
  border-radius: 0.5rem;
  cursor: pointer;
}

.tab:hover:not(.is-active) {
  border-color: var(--color-primary-dark, #900c3f);
}

.tab.is-active {
  background: var(--color-primary-dark, #900c3f);
  border-color: var(--color-primary-dark, #900c3f);
  color: #fff;
}

.count {
  opacity: 0.85;
}
</style>
