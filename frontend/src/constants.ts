import type { IngredientCategory, SpiceLevel } from '@/types'

export const SPICE_LABELS: Record<SpiceLevel, string> = {
  mild: 'Mild',
  medium: 'Medium',
  hot: 'Hot',
  'extra-hot': 'Extra hot',
}

export const SPICE_LEVELS: SpiceLevel[] = ['mild', 'medium', 'hot', 'extra-hot']

export const MAX_PORTIONS = 5
export const MAX_BOWLS = 10
export const MAX_BOWL_LABEL_LENGTH = 60

export const LOW_STOCK_THRESHOLD = 10

export const INGREDIENT_CATEGORIES: IngredientCategory[] = [
  'broth',
  'noodle',
  'meat',
  'veg',
  'sauce',
]

export const CATEGORY_LABELS: Record<IngredientCategory, string> = {
  broth: 'Broth',
  noodle: 'Noodle',
  meat: 'Meat',
  veg: 'Veg',
  sauce: 'Sauce',
}
