import { Router } from 'express'
import { z } from 'zod'
import { requireAuth } from '../middleware/auth.js'
import { getCurrentUser, loginUser, registerUser } from '../services/authService.js'

const router = Router()

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.email('Valid email is required'),
  phone: z.string().trim().min(1, 'Phone number is required').max(30),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
})

const loginSchema = z.object({
  email: z.email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
})

router.post('/register', async (req, res) => {
  const payload = registerSchema.parse(req.body)
  const result = await registerUser(payload)
  res.status(201).json(result)
})

router.post('/login', async (req, res) => {
  const payload = loginSchema.parse(req.body)
  const result = await loginUser(payload.email, payload.password)
  res.status(200).json(result)
})

router.get('/me', requireAuth, async (req, res) => {
  const user = await getCurrentUser(req.user!.userId)
  res.status(200).json({ user })
})

export default router
