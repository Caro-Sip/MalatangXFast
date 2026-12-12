import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common'
import { Prisma } from '@prisma/client'
import type { Response } from 'express'
import { AppError } from '../errors'

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const res = ctx.getResponse<Response>()

    if (exception instanceof AppError) {
      res.status(exception.getStatus()).json({
        error: exception.code,
        message: exception.message,
        ...(exception.details ? { details: exception.details } : {}),
      })
      return
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus()
      const payload = exception.getResponse()

      if (status === HttpStatus.TOO_MANY_REQUESTS) {
        res.status(status).json({
          error: 'too_many_requests',
          message: 'Too many requests. Please try again later.',
        })
        return
      }

      if (status === HttpStatus.BAD_REQUEST && typeof payload === 'object' && payload !== null) {
        const body = payload as { message?: string | string[]; error?: string }
        const rawMessages = Array.isArray(body.message)
          ? body.message
          : body.message
            ? [body.message]
            : ['Request validation failed.']

        res.status(400).json({
          error: 'validation_error',
          message: 'Request validation failed.',
          issues: rawMessages.map((msg) => ({ path: '', message: String(msg) })),
        })
        return
      }

      if (status === HttpStatus.NOT_FOUND) {
        res.status(404).json({
          error: 'not_found',
          message: 'Route not found.',
        })
        return
      }

      if (typeof payload === 'object' && payload !== null) {
        const obj = payload as Record<string, unknown>
        res.status(status).json({
          error: typeof obj.error === 'string' ? obj.error : 'http_error',
          message: typeof obj.message === 'string' ? obj.message : exception.message,
        })
        return
      }

      res.status(status).json({
        error: 'http_error',
        message: String(payload),
      })
      return
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        res.status(409).json({
          error: 'unique_constraint_violation',
          message: 'A record with that unique value already exists.',
        })
        return
      }
      if (exception.code === 'P2025') {
        res.status(404).json({
          error: 'not_found',
          message: 'The requested record was not found.',
        })
        return
      }
    }

    // Never leak stack traces or internal error messages to clients
    console.error('Unhandled server error:', exception)
    res.status(500).json({
      error: 'internal_server_error',
      message: 'An unexpected error occurred.',
    })
  }
}
