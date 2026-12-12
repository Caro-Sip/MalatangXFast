import { Transform, Type } from 'class-transformer'
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator'
import type { OrderStatus } from '@prisma/client'
import type { ApiSpiceLevel } from '../common/serializers'

export const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'accepted',
  'preparing',
  'ready',
  'collected',
  'declined',
]

export const SPICE_LEVELS: ApiSpiceLevel[] = ['mild', 'medium', 'hot', 'extra-hot']

export class CreateOrderBowlItemDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  ingredientId!: string

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  quantity!: number
}

export class CreateOrderBowlDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  label?: string

  @IsOptional()
  @IsIn(SPICE_LEVELS)
  spiceLevel: ApiSpiceLevel = 'medium'

  @IsArray()
  @ArrayMinSize(1, { message: 'At least one item (broth) is required per bowl' })
  @ValidateNested({ each: true })
  @Type(() => CreateOrderBowlItemDto)
  items!: CreateOrderBowlItemDto[]
}

export class CreateOrderDto {
  @IsOptional()
  @IsBoolean()
  cutlery = false

  @IsArray()
  @ArrayMinSize(1, { message: 'At least one bowl is required' })
  @ArrayMaxSize(10, { message: 'Maximum 10 bowls per order' })
  @ValidateNested({ each: true })
  @Type(() => CreateOrderBowlDto)
  bowls!: CreateOrderBowlDto[]
}

export class UpdateOrderStatusDto {
  @IsIn(ORDER_STATUSES)
  status!: OrderStatus
}

export class DeclineOrderDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1, { message: 'Decline reason is required' })
  @MaxLength(500)
  reason!: string
}
