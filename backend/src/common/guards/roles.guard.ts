import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import type { UserRole } from '@prisma/client'
import type { Request } from 'express'
import { ROLES_KEY } from '../decorators/roles.decorator'
import { AppError } from '../errors'
import type { AuthTokenPayload } from './jwt-auth.guard'

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (!requiredRoles || requiredRoles.length === 0) {
      return true
    }

    const req = context.switchToHttp().getRequest<Request & { user?: AuthTokenPayload }>()
    if (!req.user) {
      throw new AppError(401, 'unauthorized', 'Authentication required.')
    }
    if (!requiredRoles.includes(req.user.role)) {
      throw new AppError(403, 'forbidden', 'You do not have permission to perform this action.')
    }
    return true
  }
}
