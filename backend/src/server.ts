import 'dotenv/config'
import { createApp } from './app.js'
import { prisma } from './lib/prisma.js'

const port = Number(process.env.PORT ?? 3000)
const app = createApp()

const server = app.listen(port, () => {
  console.log(`MalatangXFast API listening on http://localhost:${port}`)
})

async function shutdown(signal: string) {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`)
  server.close(async () => {
    await prisma.$disconnect()
    process.exit(0)
  })
}

process.on('SIGINT', () => void shutdown('SIGINT'))
process.on('SIGTERM', () => void shutdown('SIGTERM'))
