import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Broth, Ingredient, IngredientCategory, Sauce } from '@/types'
import { fetchMenu } from '@/api/menuApi'
import { apiRequest } from '@/api/http'

const NOODLE_IDS = new Set(['wheat-noodles', 'glass-noodles'])
const MEAT_IDS = new Set(['chicken', 'beef', 'fish-balls'])

function inferIngredientCategory(item: Ingredient): IngredientCategory {
  if (item.category) return item.category
  if (NOODLE_IDS.has(item.id)) return 'noodle'
  if (MEAT_IDS.has(item.id)) return 'meat'
  return 'veg'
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
    ...broths.value.map((b) => ({ ...b, category: 'broth' as const })),
    ...ingredients.value.map((i) => ({ ...i, category: inferIngredientCategory(i) })),
    ...sauces.value.map((s) => ({ ...s, category: 'sauce' as const })),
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
    const base =
      name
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

  function upsertLocalIngredient(item: Ingredient, previousCategory?: IngredientCategory) {
    if (previousCategory && previousCategory !== item.category) {
      broths.value = broths.value.filter((b) => b.id !== item.id)
      ingredients.value = ingredients.value.filter((i) => i.id !== item.id)
      sauces.value = sauces.value.filter((s) => s.id !== item.id)
    }

    if (item.category === 'broth') {
      const idx = broths.value.findIndex((b) => b.id === item.id)
      if (idx === -1) broths.value.push({ ...item, category: 'broth' })
      else broths.value[idx] = { ...item, category: 'broth' }
    } else if (item.category === 'sauce') {
      const idx = sauces.value.findIndex((s) => s.id === item.id)
      if (idx === -1) sauces.value.push({ ...item, category: 'sauce' })
      else sauces.value[idx] = { ...item, category: 'sauce' }
    } else {
      const idx = ingredients.value.findIndex((i) => i.id === item.id)
      if (idx === -1) ingredients.value.push(item)
      else ingredients.value[idx] = item
    }
  }

  async function createIngredient(input: CreateIngredientInput): Promise<Ingredient> {
    const payload = {
      id: slugify(input.name),
      name: input.name.trim(),
      category: input.category,
      price: Number(input.price),
      ...(input.portionLabel?.trim() ? { portionLabel: input.portionLabel.trim() } : {}),
      allergens: input.allergens,
      stockQuantity: input.stockQuantity,
      isAvailable: input.isAvailable,
    }

    const res = await apiRequest<{ ingredient: Ingredient }>('POST', '/ingredients', payload)
    upsertLocalIngredient(res.ingredient)
    return res.ingredient
  }

  async function updateIngredient(
    id: string,
    patch: Partial<Omit<Ingredient, 'id'>>,
  ): Promise<Ingredient> {
    const existing = allItems.value.find((i) => i.id === id)
    const body: Record<string, unknown> = {}
    if (patch.name !== undefined) body.name = patch.name.trim()
    if (patch.category !== undefined) body.category = patch.category
    if (patch.price !== undefined) body.price = Number(patch.price)
    if (patch.portionLabel !== undefined) {
      body.portionLabel = patch.portionLabel.trim() || null
    }
    if (patch.allergens !== undefined) body.allergens = patch.allergens
    if (patch.stockQuantity !== undefined) body.stockQuantity = patch.stockQuantity
    if (patch.isAvailable !== undefined) body.isAvailable = patch.isAvailable

    const res = await apiRequest<{ ingredient: Ingredient }>(
      'PATCH',
      `/ingredients/${encodeURIComponent(id)}`,
      body,
    )
    upsertLocalIngredient(res.ingredient, existing?.category)
    return res.ingredient
  }

  async function setAvailability(id: string, isAvailable: boolean): Promise<Ingredient> {
    const existing = allItems.value.find((i) => i.id === id)
    const res = await apiRequest<{ ingredient: Ingredient }>(
      'PATCH',
      `/ingredients/${encodeURIComponent(id)}/availability`,
      { isAvailable },
    )
    upsertLocalIngredient(res.ingredient, existing?.category)
    return res.ingredient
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
