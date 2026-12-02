export type UserRole = 'customer' | 'staff' | 'admin'

export interface User {
  id: string | number
  name: string
  email: string
  phone: string
  role: UserRole
}

export type SpiceLevel = 'mild' | 'medium' | 'hot' | 'extra-hot'

export type IngredientCategory = 'broth' | 'noodle' | 'meat' | 'veg' | 'sauce'

export interface Ingredient {
  id: string
  name: string
  price: number // per portion
  portionGrams?: number
  portionLabel?: string
  category?: IngredientCategory
  allergens: string[] // empty = "No listed allergens"
  isAvailable: boolean
  imageUrl?: string
  stockQuantity?: number
}

export interface Broth extends Ingredient {
  category?: 'broth'
  volumeMl?: number
}

export interface Sauce extends Ingredient {
  category?: 'sauce'
  volumeMl?: number
}

export interface Menu {
  broths: Broth[]
  ingredients: Ingredient[]
  sauces: Sauce[]
}

export interface SummaryLine {
  id: string
  name: string // e.g. "Mala broth base"
  quantity: number
  price: number // line total (unit price x quantity)
}

export interface SummaryGroup {
  id: 'bowl' | 'sauce'
  title: string // "Malatang bowl" / "Custom sauce"
  subtotal: number
  lines: SummaryLine[]
}

export interface BowlDraft {
  id: string
  label: string
  selectedBrothId: string | null
  spiceLevel: SpiceLevel
  ingredientQuantities: Record<string, number>
  sauceQuantities: Record<string, number>
}

export interface BowlSummaryData {
  id: string
  bowlNumber: number
  label: string
  spiceLevel: SpiceLevel
  groups: SummaryGroup[]
  subtotal: number
  allergens: string[]
  hasValidBroth: boolean
}

export type OrderStatus =
  | 'pending'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'collected'
  | 'declined'

export interface CreateOrderBowlItemPayload {
  ingredientId: string
  quantity: number
}

export interface CreateOrderBowlPayload {
  label?: string
  spiceLevel: SpiceLevel
  items: CreateOrderBowlItemPayload[]
}

export interface CreateOrderPayload {
  cutlery: boolean
  bowls: CreateOrderBowlPayload[]
}

export interface OrderBowlItem {
  id: number
  bowlId: number
  ingredientId: string
  name: string
  category: IngredientCategory
  quantity: number
  unitPrice: number
}

export interface OrderBowl {
  id: number
  orderId: number
  bowlNumber: number
  label?: string
  spiceLevel: SpiceLevel
  subtotalPrice: number
  allergens: string[]
  items: OrderBowlItem[]
}

export interface Order {
  id: number
  customerId: number | null
  status: OrderStatus
  cutlery: boolean
  totalPrice: number
  bowlCount: number
  pickupName: string
  pickupEmail: string
  pickupPhone: string
  declineReason?: string
  allergens: string[]
  bowls: OrderBowl[]
  createdAt: string
  updatedAt: string
}
