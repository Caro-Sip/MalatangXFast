<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { Ingredient, IngredientCategory } from '@/types'
import { CATEGORY_LABELS, INGREDIENT_CATEGORIES, LOW_STOCK_THRESHOLD } from '@/constants'
import { useMenuStore } from '@/stores/menuStore'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import SubNav, { type SubNavLink } from '@/components/SubNav.vue'
import TabBar, { type TabItem } from '@/components/TabBar.vue'
import IngredientTable from '@/components/IngredientTable.vue'
import IngredientFormModal, { type IngredientFormValues } from '@/components/IngredientFormModal.vue'
import InlineAlert from '@/components/InlineAlert.vue'
import BaseButton from '@/components/BaseButton.vue'

type CategoryFilter = 'all' | IngredientCategory

const ADMIN_LINKS: SubNavLink[] = [
  { label: 'Inventory', to: '/admin/inventory' },
  { label: 'Users', to: '/admin/users' },
  { label: 'Order queue', to: '/staff/orders' },
]

const menu = useMenuStore()

const categoryFilter = ref<CategoryFilter>('all')
const formTarget = ref<null | 'new' | Ingredient>(null)
const isSaving = ref(false)
const saveError = ref<string | null>(null)
const busyIds = ref<Record<string, boolean>>({})

onMounted(() => {
  if (menu.allItems.length === 0) {
    void menu.load()
  }
})

const categoryTabs = computed<TabItem[]>(() => [
  { key: 'all', label: 'All', count: menu.allItems.length },
  ...INGREDIENT_CATEGORIES.map((cat) => ({
    key: cat,
    label: CATEGORY_LABELS[cat],
    count: menu.allItems.filter((i) => i.category === cat).length,
  })),
])

const visibleIngredients = computed(() => {
  if (categoryFilter.value === 'all') return menu.allItems
  return menu.allItems.filter((i) => i.category === categoryFilter.value)
})

const lowStockCount = computed(
  () =>
    menu.allItems.filter(
      (i) => i.isAvailable && (i.stockQuantity ?? 0) <= LOW_STOCK_THRESHOLD,
    ).length,
)

const modalIngredient = computed(() =>
  formTarget.value && formTarget.value !== 'new' ? formTarget.value : null,
)

function openCreate() {
  saveError.value = null
  formTarget.value = 'new'
}

function openEdit(id: string) {
  const found = menu.allItems.find((i) => i.id === id)
  if (!found) return
  saveError.value = null
  formTarget.value = found
}

function closeModal() {
  if (isSaving.value) return
  formTarget.value = null
  saveError.value = null
}

async function handleSave(values: IngredientFormValues) {
  isSaving.value = true
  saveError.value = null
  try {
    if (formTarget.value === 'new') {
      await menu.createIngredient(values)
    } else if (formTarget.value) {
      await menu.updateIngredient(formTarget.value.id, values)
    }
    formTarget.value = null
  } catch (err: unknown) {
    saveError.value = err instanceof Error ? err.message : 'Could not save ingredient.'
  } finally {
    isSaving.value = false
  }
}

async function handleToggleAvailable(id: string) {
  const found = menu.allItems.find((i) => i.id === id)
  if (!found) return
  busyIds.value = { ...busyIds.value, [id]: true }
  try {
    await menu.setAvailability(id, !found.isAvailable)
  } finally {
    const { [id]: _, ...rest } = busyIds.value
    busyIds.value = rest
  }
}
</script>

<template>
  <DefaultLayout>
    <template #sub-nav>
      <SubNav :links="ADMIN_LINKS" />
    </template>

    <main class="page">
      <header class="top">
        <div>
          <h1 class="heading">Inventory management</h1>
          <p class="tagline">
            {{ menu.allItems.length }} items · {{ lowStockCount }} low stock (≤ {{ LOW_STOCK_THRESHOLD }})
          </p>
        </div>

        <BaseButton @click="openCreate">+ Add ingredient</BaseButton>
      </header>

      <InlineAlert v-if="menu.loadError">
        <span>{{ menu.loadError }}</span>
        <BaseButton @click="menu.load()">Try again</BaseButton>
      </InlineAlert>

      <p v-else-if="menu.isLoading && menu.allItems.length === 0" class="loading">
        Loading inventory…
      </p>

      <template v-else>
        <div class="toolbar">
          <TabBar v-model="categoryFilter" :tabs="categoryTabs" />
        </div>

        <IngredientTable
          :ingredients="visibleIngredients"
          :busy-ids="busyIds"
          @edit="openEdit"
          @toggle-available="handleToggleAvailable"
        />
      </template>

      <IngredientFormModal
        :open="formTarget !== null"
        :ingredient="modalIngredient"
        :loading="isSaving"
        :error="saveError"
        @save="handleSave"
        @cancel="closeModal"
      />
    </main>
  </DefaultLayout>
</template>

<style scoped>
.page {
  width: 100%;
  max-width: 100rem;
  margin-inline: auto;
  padding: 1.5rem clamp(1rem, 2.5vw, 2.5rem) 3rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.top {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 1rem;
}

.heading {
  margin: 0;
  font-family: var(--font-heading);
  font-size: clamp(2rem, 3.2vw, 2.6rem);
  text-transform: uppercase;
  color: var(--color-text, #1e1e1e);
}

.tagline,
.loading {
  margin: 0.15rem 0 0;
  color: var(--color-border-strong, #767676);
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}
</style>
