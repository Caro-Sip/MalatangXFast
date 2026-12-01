import { Router } from 'express'
import { z } from 'zod'
import { requireAuth, requireRole } from '../middleware/auth.js'
import {
  createIngredient,
  getGroupedMenu,
  getIngredientById,
  listIngredients,
  setIngredientAvailability,
  updateIngredient,
} from '../services/menuService.js'

const router = Router()

const categorySchema = z.enum(['broth', 'noodle', 'meat', 'veg', 'sauce'])

const createIngredientSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9-]+$/i, 'ID must contain only letters, numbers, and hyphens'),
  name: z.string().trim().min(1).max(100),
  category: categorySchema,
  price: z.number().min(0).max(1000),
  portionGrams: z.number().int().positive().optional(),
  volumeMl: z.number().int().positive().optional(),
  portionLabel: z.string().trim().max(50).optional(),
  allergens: z.array(z.string().trim().min(1)).optional(),
  stockQuantity: z.number().int().min(0).optional(),
  isAvailable: z.boolean().optional(),
  imageUrl: z.string().trim().url().optional(),
})

const updateIngredientSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  category: categorySchema.optional(),
  price: z.number().min(0).max(1000).optional(),
  portionGrams: z.number().int().positive().nullable().optional(),
  volumeMl: z.number().int().positive().nullable().optional(),
  portionLabel: z.string().trim().max(50).nullable().optional(),
  allergens: z.array(z.string().trim().min(1)).optional(),
  stockQuantity: z.number().int().min(0).optional(),
  isAvailable: z.boolean().optional(),
  imageUrl: z.string().trim().url().nullable().optional(),
})

const availabilitySchema = z.object({
  isAvailable: z.boolean(),
})

// Grouped menu for the bowl builder
router.get('/menu', async (_req, res) => {
  const menu = await getGroupedMenu()
  res.status(200).json(menu)
})

// Flat ingredients list (with optional category filter)
router.get('/ingredients', async (req, res) => {
  const category = req.query.category ? categorySchema.parse(req.query.category) : undefined
  const items = await listIngredients(category)
  res.status(200).json({ ingredients: items })
})

router.get('/ingredients/:id', async (req, res) => {
  const item = await getIngredientById(String(req.params.id))
  res.status(200).json({ ingredient: item })
})

router.post('/ingredients', requireAuth, requireRole('admin'), async (req, res) => {
  const payload = createIngredientSchema.parse(req.body)
  const created = await createIngredient(payload)
  res.status(201).json({ ingredient: created })
})

router.patch('/ingredients/:id', requireAuth, requireRole('admin'), async (req, res) => {
  const payload = updateIngredientSchema.parse(req.body)
  const updated = await updateIngredient(String(req.params.id), payload)
  res.status(200).json({ ingredient: updated })
})

router.patch(
  '/ingredients/:id/availability',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    const { isAvailable } = availabilitySchema.parse(req.body)
    const updated = await setIngredientAvailability(String(req.params.id), isAvailable)
    res.status(200).json({ ingredient: updated })
  },
)

export default router
