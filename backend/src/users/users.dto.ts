import { Transform } from 'class-transformer'
import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator'
import type { UserRole } from '@prisma/client'

export const USER_ROLES: UserRole[] = ['customer', 'staff', 'admin']

export class CreateUserDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string

  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail()
  email!: string

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(30)
  phone!: string

  @IsIn(USER_ROLES)
  role!: UserRole

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string
}

export class UpdateUserDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail()
  email?: string

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(30)
  phone?: string

  @IsOptional()
  @IsIn(USER_ROLES)
  role?: UserRole

  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password?: string
}
