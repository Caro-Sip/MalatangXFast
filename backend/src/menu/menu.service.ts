import { Inject, Injectable } from '@nestjs/common'
import type { IngredientCategory } from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service'
import { AppError } from '../common/errors'
import { serializeIngredient } from '../common/serializers'
import type { CreateIngredientDto, UpdateIngredientDto } from './menu.dto'

@Injectable()
export class MenuService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async getGroupedMenu() {
    const all = await this.prisma.ingredient.findMany({
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    })

    const serialized = all.map(serializeIngredient)
    return {
      broths: serialized.filter((i) => i.category === 'broth'),
      ingredients: serialized.filter((i) => i.category !== 'broth' && i.category !== 'sauce'),
      sauces: serialized.filter((i) => i.category === 'sauce'),
    }
  }

  async listIngredients(category?: IngredientCategory) {
    const items = await this.prisma.ingredient.findMany({
      where: category ? { category } : undefined,
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    })
    return items.map(serializeIngredient)
  }

  async getIngredientById(id: string) {
    const item = await this.prisma.ingredient.findUnique({ where: { id } })
    if (!item) {
      throw new AppError(404, 'ingredient_not_found', `Ingredient "${id}" was not found.`)
    }
    return serializeIngredient(item)
  }

  async createIngredient(input: CreateIngredientDto) {
    const id = input.id.trim().toLowerCase()
    const existing = await this.prisma.ingredient.findUnique({ where: { id } })
    if (existing) {
      throw new AppError(409, 'ingredient_already_exists', `Ingredient "${id}" already exists.`)
    }

    const created = await this.prisma.ingredient.create({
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

  async updateIngredient(id: string, input: UpdateIngredientDto) {
    const existing = await this.prisma.ingredient.findUnique({ where: { id } })
    if (!existing) {
      throw new AppError(404, 'ingredient_not_found', `Ingredient "${id}" was not found.`)
    }

    const updated = await this.prisma.ingredient.update({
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

  async setIngredientAvailability(id: string, isAvailable: boolean) {
    return this.updateIngredient(id, { isAvailable })
  }
}
