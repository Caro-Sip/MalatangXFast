import type { IngredientCategory } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { AppError } from '../lib/errors.js'
import { serializeIngredient } from '../lib/serializers.js'

export interface CreateIngredientInput {
  id: string
  name: string
  category: IngredientCategory
  price: number
  portionGrams?: number
  volumeMl?: number
  portionLabel?: string
  allergens?: string[]
  stockQuantity?: number
  isAvailable?: boolean
  imageUrl?: string
}

export interface UpdateIngredientInput {
  name?: string
  category?: IngredientCategory
  price?: number
  portionGrams?: number | null
  volumeMl?: number | null
  portionLabel?: string | null
  allergens?: string[]
  stockQuantity?: number
  isAvailable?: boolean
  imageUrl?: string | null
}

export async function getGroupedMenu() {
  const all = await prisma.ingredient.findMany({
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
  })

  const serialized = all.map(serializeIngredient)
  return {
    broths: serialized.filter((i) => i.category === 'broth'),
    ingredients: serialized.filter((i) => i.category !== 'broth' && i.category !== 'sauce'),
    sauces: serialized.filter((i) => i.category === 'sauce'),
  }
}

export async function listIngredients(category?: IngredientCategory) {
  const items = await prisma.ingredient.findMany({
    where: category ? { category } : undefined,
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
  })
  return items.map(serializeIngredient)
}

export async function getIngredientById(id: string) {
  const item = await prisma.ingredient.findUnique({ where: { id } })
  if (!item) {
    throw new AppError(404, 'ingredient_not_found', `Ingredient "${id}" was not found.`)
  }
  return serializeIngredient(item)
}

export async function createIngredient(input: CreateIngredientInput) {
  const id = input.id.trim().toLowerCase()
  const existing = await prisma.ingredient.findUnique({ where: { id } })
  if (existing) {
    throw new AppError(409, 'ingredient_already_exists', `Ingredient "${id}" already exists.`)
  }

  const created = await prisma.ingredient.create({
    data: {
      id,
      name: input.name.trim(),
      category: input.category,
      price: input.price,
      portionGrams: input.portionGrams ?? null,
      volumeMl: input.volumeMl ?? null,
      portionLabel: input.portionLabel ?? null,
      allergens: input.allergens ?? [],
      stockQuantity: input.stockQuantity ?? 50,
      isAvailable: input.isAvailable ?? true,
      imageUrl: input.imageUrl ?? null,
    },
  })

  return serializeIngredient(created)
}

export async function updateIngredient(id: string, input: UpdateIngredientInput) {
  const existing = await prisma.ingredient.findUnique({ where: { id } })
  if (!existing) {
    throw new AppError(404, 'ingredient_not_found', `Ingredient "${id}" was not found.`)
  }

  const updated = await prisma.ingredient.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.price !== undefined ? { price: input.price } : {}),
      ...(input.portionGrams !== undefined ? { portionGrams: input.portionGrams } : {}),
      ...(input.volumeMl !== undefined ? { volumeMl: input.volumeMl } : {}),
      ...(input.portionLabel !== undefined ? { portionLabel: input.portionLabel } : {}),
      ...(input.allergens !== undefined ? { allergens: input.allergens } : {}),
      ...(input.stockQuantity !== undefined ? { stockQuantity: input.stockQuantity } : {}),
      ...(input.isAvailable !== undefined ? { isAvailable: input.isAvailable } : {}),
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
    },
  })

  return serializeIngredient(updated)
}

export async function setIngredientAvailability(id: string, isAvailable: boolean) {
  return updateIngredient(id, { isAvailable })
}
