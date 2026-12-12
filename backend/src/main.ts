import 'dotenv/config'
import 'reflect-metadata'
import { createNestApp } from './app.factory'
import { PrismaService } from './prisma/prisma.service'

async function bootstrap() {
  const port = Number(process.env.PORT ?? 3000)
  const app = await createNestApp()
  app.enableShutdownHooks()

  await app.listen(port)
  console.log(`MalatangXFast NestJS API listening on http://localhost:${port}/api`)

  const prisma = app.get(PrismaService)
  const shutdown = async () => {
    await app.close()
    await prisma.$disconnect()
    process.exit(0)
  }

  process.on('SIGINT', () => void shutdown())
  process.on('SIGTERM', () => void shutdown())
}

void bootstrap()
