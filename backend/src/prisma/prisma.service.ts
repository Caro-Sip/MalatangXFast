import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { PrismaClient } from '@prisma/client'

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    })
  }

  async onModuleInit() {
    try {
      await this.$connect()
    } catch {
      // Allow app boot / health check to report 503 if DB is temporarily unreachable
    }
  }

  async onModuleDestroy() {
    await this.$disconnect()
  }
}
