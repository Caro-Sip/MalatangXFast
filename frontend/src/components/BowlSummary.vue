<script setup lang="ts">
import type { SpiceLevel, SummaryGroup } from '@/types'
import { SPICE_LABELS } from '@/constants'
import { formatPrice } from '@/utils/formatPrice'

defineProps<{
  groups: SummaryGroup[]
  bowlNumber?: number
  label?: string
  spiceLevel?: SpiceLevel
  subtotal?: number
  active?: boolean
  canRemove?: boolean
}>()

defineEmits<{
  select: []
  remove: []
}>()
</script>

<template>
  <div class="bowl" :class="{ 'has-card': bowlNumber !== undefined, 'is-active': active }">
    <header v-if="bowlNumber !== undefined" class="bowl-head">
      <div class="bowl-title-wrap">
        <span class="bowl-title">
          Bowl #{{ bowlNumber }}<template v-if="label?.trim()"> · {{ label.trim() }}</template>
        </span>
        <span v-if="spiceLevel" class="bowl-spice">{{ SPICE_LABELS[spiceLevel] }} heat</span>
      </div>

      <div class="bowl-actions">
        <span v-if="subtotal !== undefined" class="bowl-subtotal">{{ formatPrice(subtotal) }}</span>
        <button
          v-if="!active"
          type="button"
          class="bowl-link"
          @click="$emit('select')"
        >
          Edit
        </button>
        <button
          v-if="canRemove"
          type="button"
          class="bowl-link danger"
          :aria-label="`Remove Bowl #${bowlNumber}`"
          @click="$emit('remove')"
        >
          Remove
        </button>
      </div>
    </header>

    <template v-if="groups.length">
      <section v-for="group in groups" :key="group.id" class="group">
        <div class="group-row">
          <h3 class="group-title">{{ group.title }}</h3>
          <span class="group-total">{{ formatPrice(group.subtotal) }}</span>
        </div>
        <ul class="lines">
          <li v-for="line in group.lines" :key="line.id" class="line">
            <span>{{ line.quantity }} × {{ line.name }}</span>
            <span>{{ formatPrice(line.price) }}</span>
          </li>
        </ul>
      </section>
    </template>
    <p v-else-if="bowlNumber !== undefined" class="bowl-empty">
      Choose a broth for Bowl #{{ bowlNumber }}.
    </p>
  </div>
</template>

<style scoped>
.bowl {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.bowl.has-card {
  padding: 0.75rem;
  border: 1px solid #e2ddd8;
  border-radius: calc(var(--radius, 0.75rem) - 0.15rem);
  background: var(--color-bg, #fff);
}

.bowl.has-card.is-active {
  border-color: var(--color-brand, #f16244);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--color-brand, #f16244), transparent 70%);
}

.bowl-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.5rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px dashed #e2ddd8;
}

.bowl-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 0;
}

.bowl-title {
  font-weight: 700;
  font-size: 0.95rem;
  color: var(--color-text, #1e1e1e);
  word-break: break-word;
}

.bowl-spice {
  font-size: 0.8rem;
  color: var(--color-border-strong, #767676);
}

.bowl-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
}

.bowl-subtotal {
  font-weight: 700;
  font-size: 0.95rem;
  color: var(--color-text, #1e1e1e);
}

.bowl-link {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-primary, #c70039);
  cursor: pointer;
  text-decoration: underline;
}

.bowl-link.danger {
  color: var(--color-error, #b3261e);
}

.bowl-empty {
  margin: 0;
  font-size: 0.875rem;
  color: var(--color-border-strong, #767676);
}

.group-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-weight: 700;
}
.group-title {
  margin: 0;
  font-size: 1rem;
  color: var(--color-text, #1e1e1e);
}
.group-total {
  font-size: 1rem;
  color: var(--color-text, #1e1e1e);
}
.lines {
  margin: 0.25rem 0 0;
  padding: 0;
  list-style: none;
}
.line {
  display: flex;
  justify-content: space-between;
  padding: 0.25rem 0;
  font-size: 0.95rem;
  color: var(--color-text-secondary, #363636);
}
</style>
