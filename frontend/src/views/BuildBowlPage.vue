<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { MAX_BOWL_LABEL_LENGTH, SPICE_LEVELS } from '@/constants'
import { useAuthStore } from '@/stores/auth'
import { useMenuStore } from '@/stores/menuStore'
import { useOrderDraftStore } from '@/stores/orderDraftStore'
import { formatPrice } from '@/utils/formatPrice'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import PageIntro from '@/components/PageIntro.vue'
import PickupNotice from '@/components/PickupNotice.vue'
import BrothPanel from '@/components/BrothPanel.vue'
import IngredientGrid from '@/components/IngredientGrid.vue'
import SaucePanel from '@/components/SaucePanel.vue'
import AllergenDisclaimer from '@/components/AllergenDisclaimer.vue'
import BuildSummary from '@/components/BuildSummary.vue'
import InlineAlert from '@/components/InlineAlert.vue'
import BaseButton from '@/components/BaseButton.vue'

const router = useRouter()
const auth = useAuthStore()
const menu = useMenuStore()
const draft = useOrderDraftStore()

onMounted(() => {
  menu.load()
})

// TODO(multi-bowl): Support building multiple bowls (1..10) in one pickup order.
// See docs/adr/0001-multi-bowl-orders.md and docs/adr/0002-backend-first-rollout-with-frontend-todos.md.
// Planned UI changes:
// - Add a bowl switcher / tabs or "Add another bowl" flow so customers can switch between, label, duplicate, or remove bowls.
// - Bind BrothPanel, IngredientGrid, and SaucePanel to the currently active bowl in useOrderDraftStore().
// - Pass all drafted bowls (plus activeBowlIndex and bowlCount) into BuildSummary.
function review() {
  if (!draft.canReview) return
  router.push('/review')
}
</script>

<template>
  <DefaultLayout>
    <main class="page">
      <header class="top">
        <PageIntro
          title="Build your bowls"
          tagline="Mix and match bowls for your whole pickup order. Priced by the portion."
        />
        <PickupNotice title="Counter pickup only" text="Next available · Pay at pickup" />
      </header>

      <InlineAlert v-if="menu.loadError">
        <span>{{ menu.loadError }}</span>
        <BaseButton @click="menu.load()">Try again</BaseButton>
      </InlineAlert>

      <p v-else-if="menu.isLoading" class="loading">Loading menu…</p>

      <div v-else class="layout">
        <div class="main-content">
          <section class="bowl-bar" aria-label="Order bowls">
            <div class="bowl-tabs" role="tablist" aria-label="Switch active bowl">
              <button
                v-for="(bowl, index) in draft.bowlSummaries"
                :key="bowl.id"
                type="button"
                role="tab"
                class="bowl-tab"
                :class="{
                  'is-active': index === draft.activeBowlIndex,
                  'is-incomplete': !bowl.hasValidBroth,
                }"
                :aria-selected="index === draft.activeBowlIndex"
                @click="draft.selectBowl(index)"
              >
                <span class="tab-name">
                  Bowl #{{ bowl.bowlNumber }}<template v-if="bowl.label.trim()"> · {{ bowl.label.trim() }}</template>
                </span>
                <span class="tab-price">{{ formatPrice(bowl.subtotal) }}</span>
              </button>

              <button
                type="button"
                class="bowl-tab add-tab"
                :disabled="!draft.canAddBowl"
                @click="draft.addBowl()"
              >
                + Add bowl
              </button>
            </div>

            <div class="bowl-controls">
              <label class="label-field" for="bowl-label">
                <span class="sr-only">Bowl label</span>
                <input
                  id="bowl-label"
                  type="text"
                  class="input bowl-label-input"
                  :value="draft.activeBowlLabel"
                  :maxlength="MAX_BOWL_LABEL_LENGTH"
                  placeholder="Label this bowl (optional, e.g. Friend's mild)"
                  @input="draft.setBowlLabel(($event.target as HTMLInputElement).value)"
                />
              </label>

              <div class="bowl-control-actions">
                <button
                  type="button"
                  class="ctrl-btn"
                  :disabled="!draft.canAddBowl"
                  @click="draft.duplicateBowl()"
                >
                  Duplicate bowl
                </button>
                <button
                  v-if="draft.bowlCount > 1"
                  type="button"
                  class="ctrl-btn danger"
                  @click="draft.removeBowl(draft.activeBowlIndex)"
                >
                  Remove bowl
                </button>
              </div>
            </div>
          </section>

          <BrothPanel
            :broths="menu.broths"
            :selected-broth-id="draft.selectedBrothId"
            :spice-levels="SPICE_LEVELS"
            :selected-spice="draft.selectedSpice"
            @update:broth="draft.selectBroth"
            @update:spice="draft.setSpice"
          />

          <section class="ingredients">
            <div class="section-head">
              <h2 class="section-title">Make it yours</h2>
              <p class="hint">− / + adjusts portions · Prices per portion</p>
            </div>
            <IngredientGrid
              :ingredients="menu.ingredients"
              :quantities="draft.ingredientQuantities"
              @change-quantity="draft.setIngredientQuantity"
            />
          </section>

          <SaucePanel
            :sauces="menu.sauces"
            :quantities="draft.sauceQuantities"
            @change-quantity="draft.setSauceQuantity"
          />

          <AllergenDisclaimer />
        </div>

        <div class="side">
          <BuildSummary
            :bowls="draft.bowlSummaries"
            :active-bowl-index="draft.activeBowlIndex"
            :total="draft.total"
            :allergens="draft.allergens"
            :customer-name="auth.user?.name ?? 'Guest'"
            :cutlery="draft.cutlery"
            :can-review="draft.canReview"
            :can-add-bowl="draft.canAddBowl"
            :incomplete-bowl-numbers="draft.incompleteBowlNumbers"
            @review="review"
            @select-bowl="draft.selectBowl"
            @remove-bowl="draft.removeBowl"
            @add-bowl="draft.addBowl"
            @update:cutlery="draft.setCutlery"
          />
        </div>
      </div>
    </main>
  </DefaultLayout>
</template>

<style scoped>
.page {
  width: 100%;
  max-width: 100rem;
  margin-inline: auto;
  padding: 1.5rem clamp(1rem, 2.5vw, 2.5rem);
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.top {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1rem;
}
.loading {
  color: var(--color-border-strong, #767676);
  font-size: 1.1rem;
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 21.5rem;
  gap: 1.5rem;
  align-items: start;
}
.main-content {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.side {
  position: sticky;
  top: 1rem;
}

.bowl-bar {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem;
  background: var(--color-surface, #faf6f3);
  border: 1px solid #e2ddd8;
  border-radius: var(--radius, 0.75rem);
}

.bowl-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.bowl-tab {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.85rem;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--color-text, #1e1e1e);
  background: var(--color-bg, #fff);
  border: 2px solid #d7d0c9;
  border-radius: var(--radius, 0.75rem);
  cursor: pointer;
}

.bowl-tab.is-active {
  border-color: var(--color-brand, #f16244);
  background: color-mix(in srgb, var(--color-brand, #f16244), white 90%);
}

.bowl-tab.is-incomplete:not(.is-active) {
  border-style: dashed;
}

.bowl-tab.add-tab {
  color: var(--color-primary, #c70039);
  border-style: dashed;
  border-color: var(--color-primary, #c70039);
}

.bowl-tab:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.tab-price {
  font-size: 0.85rem;
  color: var(--color-border-strong, #767676);
}

.bowl-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.label-field {
  flex: 1 1 16rem;
}

.bowl-label-input {
  padding: 0.5rem 0.75rem;
  font-size: 0.95rem;
}

.bowl-control-actions {
  display: flex;
  gap: 0.5rem;
}

.ctrl-btn {
  padding: 0.5rem 0.85rem;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-text, #1e1e1e);
  background: var(--color-bg, #fff);
  border: 1px solid var(--color-border-strong, #767676);
  border-radius: var(--radius, 0.75rem);
  cursor: pointer;
}

.ctrl-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ctrl-btn.danger {
  color: var(--color-error, #b3261e);
  border-color: var(--color-error, #b3261e);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.ingredients {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.section-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}
.section-title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 1.75rem;
  text-transform: uppercase;
  color: var(--color-text, #1e1e1e);
}
.hint {
  margin: 0;
  font-size: 0.8125rem;
  color: var(--color-border-strong, #767676);
}

@media (max-width: 64rem) {
  .layout {
    grid-template-columns: 1fr;
  }
  .side {
    position: static;
  }
}

@media (max-width: 40rem) {
  .top {
    flex-direction: column;
    align-items: flex-start;
  }
  .section-head {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
  }
}
</style>
