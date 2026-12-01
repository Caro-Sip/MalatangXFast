import { Router } from 'express'
import { z } from 'zod'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { AppError } from '../lib/errors.js'
import { createUser, deleteUser, listUsers, updateUser } from '../services/userService.js'

const router = Router()

const roleSchema = z.enum(['customer', 'staff', 'admin'])

const createUserSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email(),
  phone: z.string().trim().min(1).max(30),
  role: roleSchema,
  password: z.string().min(8).max(128),
})

const updateUserSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  email: z.email().optional(),
  phone: z.string().trim().min(1).max(30).optional(),
  role: roleSchema.optional(),
  password: z.string().min(8).max(128).optional(),
})

function parseIdParam(raw: unknown): number {
  const num = Number(raw)
  if (!Number.isInteger(num) || num <= 0) {
    throw new AppError(400, 'invalid_id', 'Invalid user ID.')
  }
  return num
}

router.use(requireAuth, requireRole('admin'))

router.get('/', async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search : undefined
  const users = await listUsers(search)
  res.status(200).json({ users })
})

router.post('/', async (req, res) => {
  const payload = createUserSchema.parse(req.body)
  const user = await createUser(payload)
  res.status(201).json({ user })
})

router.patch('/:id', async (req, res) => {
  const id = parseIdParam(req.params.id)
  const payload = updateUserSchema.parse(req.body)
  const user = await updateUser(id, payload)
  res.status(200).json({ user })
})

router.delete('/:id', async (req, res) => {
  const id = parseIdParam(req.params.id)
  await deleteUser(id, req.user!.userId)
  res.status(204).send()
})

export default router
