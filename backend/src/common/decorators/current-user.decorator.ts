import { createParamDecorator, ExecutionContext } from '@nestjs/common'
import type { Request } from 'express'
import type { AuthTokenPayload } from '../guards/jwt-auth.guard'

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthTokenPayload => {
    const req = ctx.switchToHttp().getRequest<Request & { user?: AuthTokenPayload }>()
    return req.user!
  },
)
