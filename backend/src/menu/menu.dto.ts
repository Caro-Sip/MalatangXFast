import { Transform, Type } from 'class-transformer'
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator'
import type { IngredientCategory } from '@prisma/client'

export const CATEGORIES: IngredientCategory[] = ['broth', 'noodle', 'meat', 'veg', 'sauce']

export class CreateIngredientDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  @Matches(/^[a-z0-9-]+$/i, { message: 'ID must contain only letters, numbers, and hyphens' })
  id!: string

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string

  @IsIn(CATEGORIES)
  category!: IngredientCategory

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(1000)
  price!: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  portionGrams?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  volumeMl?: number

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(50)
  portionLabel?: string

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allergens?: string[]

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stockQuantity?: number

  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean

  @IsOptional()
  @IsUrl()
  imageUrl?: string
}

export class UpdateIngredientDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string

  @IsOptional()
  @IsIn(CATEGORIES)
  category?: IngredientCategory

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(1000)
  price?: number

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  portionGrams?: number | null

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  volumeMl?: number | null

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(50)
  portionLabel?: string | null

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allergens?: string[]

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stockQuantity?: number

  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsUrl()
  imageUrl?: string | null
}

export class SetAvailabilityDto {
  @IsBoolean()
  isAvailable!: boolean
}
