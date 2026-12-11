import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Broth, Ingredient, IngredientCategory, Sauce } from '@/types'
import { fetchMenu } from '@/api/menuApi'

const NOODLE_IDS = new Set(['wheat-noodles', 'glass-noodles'])
const MEAT_IDS = new Set(['chicken', 'beef', 'fish-balls'])

function inferIngredientCategory(item: Ingredient): IngredientCategory {
  if (item.category) return item.category
  if (NOODLE_IDS.has(item.id)) return 'noodle'
  if (MEAT_IDS.has(item.id)) return 'meat'
  return 'veg'
}

function defaultStockFor(item: Ingredient): number {
  if (item.stockQuantity !== undefined) return item.stockQuantity
  if (!item.isAvailable) return 0
  if (item.id === 'fish-balls') return 8
  return 50
}

function defaultPortionLabel(item: Ingredient, category: IngredientCategory): string | undefined {
  if (item.portionLabel) return item.portionLabel
  if (category === 'broth' && 'volumeMl' in item && item.volumeMl) return `${item.volumeMl} ml`
  if (item.portionGrams) return `${item.portionGrams} g`
  if (category === 'sauce') return '1 scoop'
  return undefined
}

export interface CreateIngredientInput {
  name: string
  category: IngredientCategory
  price: number
  portionLabel?: string
  allergens: string[]
  stockQuantity: number
  isAvailable: boolean
}

export const useMenuStore = defineStore('menu', () => {
  const broths = ref<Broth[]>([])
  const ingredients = ref<Ingredient[]>([])
  const sauces = ref<Sauce[]>([])
  const isLoading = ref(false)
  const loadError = ref<string | null>(null)

  async function load() {
    if (isLoading.value) return // ignore double clicks on Retry

    isLoading.value = true
    loadError.value = null
    try {
      const menu = await fetchMenu()
      broths.value = menu.broths
      ingredients.value = menu.ingredients
      sauces.value = menu.sauces
    } catch {
      loadError.value = "We couldn't load the menu. Please try again."
    } finally {
      isLoading.value = false
    }
  }

  const allItems = computed<Ingredient[]>(() => [
    ...broths.value.map((b) => ({
      ...b,
      category: 'broth' as const,
      stockQuantity: defaultStockFor(b),
      portionLabel: defaultPortionLabel(b, 'broth'),
    })),
    ...ingredients.value.map((i) => {
      const category = inferIngredientCategory(i)
      return {
        ...i,
        category,
        stockQuantity: defaultStockFor(i),
        portionLabel: defaultPortionLabel(i, category),
      }
    }),
    ...sauces.value.map((s) => ({
      ...s,
      category: 'sauce' as const,
      stockQuantity: defaultStockFor(s),
      portionLabel: defaultPortionLabel(s, 'sauce'),
    })),
  ])

  function getIngredientById(id: string): Ingredient | undefined {
    return ingredients.value.find((i) => i.id === id)
  }

  function getBrothById(id: string): Broth | undefined {
    return broths.value.find((b) => b.id === id)
  }

  function getSauceById(id: string): Sauce | undefined {
    return sauces.value.find((s) => s.id === id)
  }

  function slugify(name: string): string {
    const base = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'item'
    const existingIds = new Set(allItems.value.map((i) => i.id))
    if (!existingIds.has(base)) return base
    let counter = 2
    while (existingIds.has(`${base}-${counter}`)) counter += 1
    return `${base}-${counter}`
  }

  function pushIntoCategoryList(item: Ingredient) {
    if (item.category === 'broth') {
      broths.value.push({ ...item, category: 'broth' })
    } else if (item.category === 'sauce') {
      sauces.value.push({ ...item, category: 'sauce' })
    } else {
      ingredients.value.push(item)
    }
  }

  function removeFromAllLists(id: string) {
    broths.value = broths.value.filter((b) => b.id !== id)
    ingredients.value = ingredients.value.filter((i) => i.id !== id)
    sauces.value = sauces.value.filter((s) => s.id !== id)
  }

  async function createIngredient(input: CreateIngredientInput): Promise<Ingredient> {
    const created: Ingredient = {
      id: slugify(input.name),
      name: input.name.trim(),
      category: input.category,
      price: Number(input.price),
      portionLabel: input.portionLabel?.trim() || undefined,
      allergens: input.allergens,
      stockQuantity: input.stockQuantity,
      isAvailable: input.isAvailable,
    }
    pushIntoCategoryList(created)
    return created
  }

  async function updateIngredient(
    id: string,
    patch: Partial<Omit<Ingredient, 'id'>>,
  ): Promise<Ingredient> {
    const current = allItems.value.find((i) => i.id === id)
    if (!current) {
      throw new Error(`Ingredient "${id}" not found.`)
    }

    const nextCategory = patch.category ?? current.category ?? inferIngredientCategory(current)
    const updated: Ingredient = {
      ...current,
      ...patch,
      id,
      category: nextCategory,
      name: patch.name !== undefined ? patch.name.trim() : current.name,
      portionLabel:
        patch.portionLabel !== undefined
          ? patch.portionLabel.trim() || undefined
          : current.portionLabel,
    }

    if (nextCategory !== current.category) {
      removeFromAllLists(id)
      pushIntoCategoryList(updated)
    } else if (nextCategory === 'broth') {
      broths.value = broths.value.map((b) => (b.id === id ? { ...updated, category: 'broth' } : b))
    } else if (nextCategory === 'sauce') {
      sauces.value = sauces.value.map((s) => (s.id === id ? { ...updated, category: 'sauce' } : s))
    } else {
      ingredients.value = ingredients.value.map((i) => (i.id === id ? updated : i))
    }

    return updated
  }

  async function setAvailability(id: string, isAvailable: boolean): Promise<Ingredient> {
    return updateIngredient(id, { isAvailable })
  }

  return {
    broths,
    ingredients,
    sauces,
    allItems,
    isLoading,
    loadError,
    load,
    fetch: load,
    getIngredientById,
    getBrothById,
    getSauceById,
    createIngredient,
    updateIngredient,
    setAvailability,
  }
})
