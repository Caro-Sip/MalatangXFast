import express from 'express'
import cors from 'cors'
import { prisma } from './lib/prisma.js'
import { errorHandler } from './middleware/errorHandler.js'
import authRoutes from './routes/authRoutes.js'
import menuRoutes from './routes/menuRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import userRoutes from './routes/userRoutes.js'

export function createApp() {
  const app = express()

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
      credentials: true,
    }),
  )
  app.use(express.json())

  app.get('/api/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`
      res.status(200).json({ status: 'ok', database: 'connected' })
    } catch {
      res.status(503).json({ status: 'error', database: 'disconnected' })
    }
  })

  app.use('/api/auth', authRoutes)
  app.use('/api', menuRoutes)
  app.use('/api/orders', orderRoutes)
  app.use('/api/users', userRoutes)

  app.use((_req, res) => {
    res.status(404).json({ error: 'not_found', message: 'Route not found.' })
  })

  app.use(errorHandler)

  return app
}
