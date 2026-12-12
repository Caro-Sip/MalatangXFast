import { HttpException } from '@nestjs/common'

export class AppError extends HttpException {
  public readonly code: string
  public readonly details?: Record<string, unknown>

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(
      {
        error: code,
        message,
        ...(details ? { details } : {}),
      },
      statusCode,
    )
    this.code = code
    this.details = details
  }
}
