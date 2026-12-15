import 'dotenv/config'
import * as argon2 from 'argon2'
import { PrismaClient, IngredientCategory, OrderStatus, SpiceLevel, UserRole } from '@prisma/client'

const prisma = new PrismaClient()

interface SeedIngredient {
  id: string
  name: string
  category: IngredientCategory
  price: number
  portionGrams?: number
  volumeMl?: number
  portionLabel?: string
  allergens: string[]
  stockQuantity: number
  isAvailable: boolean
  imageUrl?: string
}

const seedIngredients: SeedIngredient[] = [
  // Broths (Cambodia local pricing, matching frontend/src/data/menu.ts)
  { id: 'mala', name: 'Mala', category: 'broth', price: 1.25, volumeMl: 400, portionLabel: '400 ml', allergens: ['soy', 'wheat'], stockQuantity: 80, isAvailable: true },
  { id: 'tomato', name: 'Tomato', category: 'broth', price: 1.25, volumeMl: 400, portionLabel: '400 ml', allergens: [], stockQuantity: 70, isAvailable: true },
  { id: 'clear', name: 'Clear', category: 'broth', price: 1.0, volumeMl: 400, portionLabel: '400 ml', allergens: [], stockQuantity: 90, isAvailable: true },

  // Noodles, meats, veggies
  { id: 'chicken', name: 'Chicken', category: 'meat', price: 1.0, portionGrams: 80, portionLabel: '80 g', allergens: [], stockQuantity: 45, isAvailable: true },
  { id: 'wheat-noodles', name: 'Wheat noodles', category: 'noodle', price: 0.5, portionGrams: 100, portionLabel: '100 g', allergens: ['wheat'], stockQuantity: 60, isAvailable: true },
  { id: 'bok-choy', name: 'Bok choy', category: 'veg', price: 0.25, portionGrams: 60, portionLabel: '60 g', allergens: [], stockQuantity: 55, isAvailable: true },
  { id: 'mushrooms', name: 'Mushrooms', category: 'veg', price: 0.4, portionGrams: 50, portionLabel: '50 g', allergens: [], stockQuantity: 40, isAvailable: true },
  { id: 'tofu', name: 'Tofu', category: 'veg', price: 0.4, portionGrams: 80, portionLabel: '80 g', allergens: ['soy'], stockQuantity: 35, isAvailable: true },
  { id: 'beef', name: 'Beef', category: 'meat', price: 1.25, portionGrams: 80, portionLabel: '80 g', allergens: [], stockQuantity: 0, isAvailable: false },
  { id: 'scallions', name: 'Scallions', category: 'veg', price: 0.15, portionGrams: 30, portionLabel: '30 g', allergens: [], stockQuantity: 50, isAvailable: true },
  { id: 'cabbage', name: 'Cabbage', category: 'veg', price: 0.25, portionGrams: 60, portionLabel: '60 g', allergens: [], stockQuantity: 60, isAvailable: true },
  { id: 'glass-noodles', name: 'Glass noodles', category: 'noodle', price: 0.5, portionGrams: 80, portionLabel: '80 g', allergens: [], stockQuantity: 50, isAvailable: true },
  { id: 'fish-balls', name: 'Fish balls', category: 'meat', price: 0.6, portionGrams: 70, portionLabel: '70 g', allergens: ['fish'], stockQuantity: 8, isAvailable: true },
  { id: 'corn', name: 'Corn', category: 'veg', price: 0.3, portionGrams: 60, portionLabel: '60 g', allergens: [], stockQuantity: 45, isAvailable: true },
  { id: 'wood-ear', name: 'Wood ear', category: 'veg', price: 0.3, portionGrams: 40, portionLabel: '40 g', allergens: [], stockQuantity: 30, isAvailable: true },

  // Sauces
  { id: 'garlic', name: 'Garlic', category: 'sauce', price: 0.0, portionLabel: '1 scoop', allergens: [], stockQuantity: 100, isAvailable: true },
  { id: 'sesame', name: 'Sesame sauce', category: 'sauce', price: 0.15, portionLabel: '1 scoop', allergens: ['sesame', 'soy'], stockQuantity: 80, isAvailable: true },
  { id: 'vinegar', name: 'Vinegar', category: 'sauce', price: 0.0, portionLabel: '1 scoop', allergens: [], stockQuantity: 100, isAvailable: true },
  { id: 'soy-sauce', name: 'Soy sauce', category: 'sauce', price: 0.0, portionLabel: '1 scoop', allergens: ['soy', 'wheat'], stockQuantity: 100, isAvailable: true },
  { id: 'chili-oil', name: 'Chili oil', category: 'sauce', price: 0.1, portionLabel: '1 scoop', allergens: [], stockQuantity: 75, isAvailable: true },
  { id: 'peanut', name: 'Peanut sauce', category: 'sauce', price: 0.15, portionLabel: '1 scoop', allergens: ['peanut'], stockQuantity: 60, isAvailable: true },
  { id: 'oyster', name: 'Oyster sauce', category: 'sauce', price: 0.15, portionLabel: '1 scoop', allergens: ['shellfish', 'wheat'], stockQuantity: 60, isAvailable: true },
  { id: 'cilantro', name: 'Cilantro', category: 'sauce', price: 0.0, portionLabel: '1 scoop', allergens: [], stockQuantity: 90, isAvailable: true },
]

async function main() {
  console.log('Seeding MalatangXFast database...')

  // 1. Seed ingredients (idempotent upsert)
  for (const item of seedIngredients) {
    const imageUrl = item.imageUrl ?? `/icons/${item.id}.webp`
    await prisma.ingredient.upsert({
      where: { id: item.id },
      update: {
        name: item.name,
        category: item.category,
        price: item.price,
        portionGrams: item.portionGrams ?? null,
        volumeMl: item.volumeMl ?? null,
        portionLabel: item.portionLabel ?? null,
        allergens: item.allergens,
        stockQuantity: item.stockQuantity,
        isAvailable: item.isAvailable,
        imageUrl,
      },
      create: {
        id: item.id,
        name: item.name,
        category: item.category,
        price: item.price,
        portionGrams: item.portionGrams ?? null,
        volumeMl: item.volumeMl ?? null,
        portionLabel: item.portionLabel ?? null,
        allergens: item.allergens,
        stockQuantity: item.stockQuantity,
        isAvailable: item.isAvailable,
        imageUrl,
      },
    })
  }

  // 2. Seed demo users (admin, staff, customers)
  const defaultPasswordHash = await argon2.hash('password123')

  const demoUsers: Array<{ name: string; email: string; phone: string; role: UserRole }> = [
    { name: 'Admin User', email: 'admin@malatangxfast.com', phone: '012-000-001', role: 'admin' },
    { name: 'Kitchen Staff', email: 'staff@malatangxfast.com', phone: '012-000-002', role: 'staff' },
    { name: 'Sokha Chan', email: 'sokha@example.com', phone: '012-345-678', role: 'customer' },
    { name: 'Dara Kem', email: 'dara@example.com', phone: '017-987-654', role: 'customer' },
  ]

  const usersByEmail: Record<string, { id: number; name: string; email: string; phone: string }> = {}
  for (const u of demoUsers) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, phone: u.phone, role: u.role, passwordHash: defaultPasswordHash },
      create: {
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        passwordHash: defaultPasswordHash,
      },
    })
    usersByEmail[u.email] = user
  }

  // 3. Seed realistic sample orders if none exist yet
  const existingOrders = await prisma.order.count()
  if (existingOrders === 0) {
    const sokha = usersByEmail['sokha@example.com']!
    const dara = usersByEmail['dara@example.com']!

    // Order 1: Preparing multi-bowl order for Sokha
    // Bowl 1 (Sokha): Mala 1.25 + Chicken 1.00 + Wheat noodles 0.50 + Bok choy 0.25 + Sesame 0.15 = 3.15
    // Bowl 2 (Friend): Tomato 1.25 + Glass noodles 0.50 + Tofu 0.40 + Corn 0.30 + Garlic 0.00 = 2.45
    // Order total = 5.60
    await prisma.order.create({
      data: {
        customerId: sokha.id,
        status: OrderStatus.preparing,
        cutlery: true,
        totalPrice: 5.6,
        pickupName: sokha.name,
        pickupEmail: sokha.email,
        pickupPhone: sokha.phone,
        bowls: {
          create: [
            {
              bowlNumber: 1,
              label: "Sokha's spicy bowl",
              spiceLevel: SpiceLevel.hot,
              subtotalPrice: 3.15,
              items: {
                create: [
                  { ingredientId: 'mala', quantity: 1, unitPrice: 1.25 },
                  { ingredientId: 'chicken', quantity: 1, unitPrice: 1.0 },
                  { ingredientId: 'wheat-noodles', quantity: 1, unitPrice: 0.5 },
                  { ingredientId: 'bok-choy', quantity: 1, unitPrice: 0.25 },
                  { ingredientId: 'sesame', quantity: 1, unitPrice: 0.15 },
                ],
              },
            },
            {
              bowlNumber: 2,
              label: "Friend's tomato bowl",
              spiceLevel: SpiceLevel.mild,
              subtotalPrice: 2.45,
              items: {
                create: [
                  { ingredientId: 'tomato', quantity: 1, unitPrice: 1.25 },
                  { ingredientId: 'glass-noodles', quantity: 1, unitPrice: 0.5 },
                  { ingredientId: 'tofu', quantity: 1, unitPrice: 0.4 },
                  { ingredientId: 'corn', quantity: 1, unitPrice: 0.3 },
                  { ingredientId: 'garlic', quantity: 1, unitPrice: 0.0 },
                ],
              },
            },
          ],
        },
      },
    })

    // Order 2: Pending single-bowl order for Dara (Tomato 1.25 + Glass noodles 0.50 + Fish balls 2x0.60 + Mushrooms 0.40 + Chili oil 0.10 = 3.45)
    await prisma.order.create({
      data: {
        customerId: dara.id,
        status: OrderStatus.pending,
        cutlery: false,
        totalPrice: 3.45,
        pickupName: dara.name,
        pickupEmail: dara.email,
        pickupPhone: dara.phone,
        bowls: {
          create: [
            {
              bowlNumber: 1,
              spiceLevel: SpiceLevel.mild,
              subtotalPrice: 3.45,
              items: {
                create: [
                  { ingredientId: 'tomato', quantity: 1, unitPrice: 1.25 },
                  { ingredientId: 'glass-noodles', quantity: 1, unitPrice: 0.5 },
                  { ingredientId: 'fish-balls', quantity: 2, unitPrice: 0.6 },
                  { ingredientId: 'mushrooms', quantity: 1, unitPrice: 0.4 },
                  { ingredientId: 'chili-oil', quantity: 1, unitPrice: 0.1 },
                ],
              },
            },
          ],
        },
      },
    })

    // Order 3: Declined historical order for Sokha
    await prisma.order.create({
      data: {
        customerId: sokha.id,
        status: OrderStatus.declined,
        cutlery: true,
        totalPrice: 2.5,
        pickupName: sokha.name,
        pickupEmail: sokha.email,
        pickupPhone: sokha.phone,
        declineReason: 'Beef sold out right before prep.',
        bowls: {
          create: [
            {
              bowlNumber: 1,
              spiceLevel: SpiceLevel.medium,
              subtotalPrice: 2.5,
              items: {
                create: [
                  { ingredientId: 'mala', quantity: 1, unitPrice: 1.25 },
                  { ingredientId: 'beef', quantity: 1, unitPrice: 1.25 },
                ],
              },
            },
          ],
        },
      },
    })
  }

  console.log('Seed complete: 23 ingredients, 4 users, sample orders ready.')
}

main()
  .catch((err) => {
    console.error('Seed failed:', err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
