<script setup lang="ts">
defineProps<{
  steps: string[]
  currentStep: number
}>()
</script>

<template>
  <nav class="progress" aria-label="Order progress">
    <ol class="steps">
      <li
        v-for="(step, index) in steps"
        :key="step"
        class="step"
        :class="{
          'is-current': index === currentStep,
          'is-done': index < currentStep,
        }"
        :aria-current="index === currentStep ? 'step' : undefined"
      >
        <span class="step-label">{{ step }}</span>
        <span v-if="index < steps.length - 1" class="arrow" aria-hidden="true">→</span>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.steps {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.875rem;
  color: var(--color-border-strong, #767676);
}

.step {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.step.is-current .step-label {
  font-weight: 700;
  color: var(--color-text, #1e1e1e);
}

.step.is-done .step-label {
  color: var(--color-text-secondary, #363636);
}

.arrow {
  color: var(--color-border-strong, #767676);
}
</style>
