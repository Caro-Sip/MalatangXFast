import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common'
import type { OrderStatus } from '@prisma/client'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { Roles } from '../common/decorators/roles.decorator'
import { AppError } from '../common/errors'
import { JwtAuthGuard, type AuthTokenPayload } from '../common/guards/jwt-auth.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import {
  CreateOrderDto,
  DeclineOrderDto,
  ORDER_STATUSES,
  UpdateOrderStatusDto,
} from './orders.dto'
import { OrdersService } from './orders.service'

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(@Inject(OrdersService) private readonly ordersService: OrdersService) {}

  @Post()
  @Roles('customer')
  async create(@CurrentUser() user: AuthTokenPayload, @Body() body: CreateOrderDto) {
    const order = await this.ordersService.createOrder(user.userId, body)
    return { order }
  }

  @Get('latest')
  @Roles('customer')
  async latest(@CurrentUser() user: AuthTokenPayload) {
    const order = await this.ordersService.getLatestOrderForCustomer(user.userId)
    return { order }
  }

  @Get()
  @Roles('staff', 'admin')
  async list(@Query('status') status?: string, @Query('search') search?: string) {
    if (status !== undefined && !ORDER_STATUSES.includes(status as OrderStatus)) {
      throw new AppError(400, 'validation_error', `Invalid status filter: ${status}`)
    }
    const orders = await this.ordersService.listOrders({
      status: status as OrderStatus | undefined,
      search,
    })
    return { orders }
  }

  @Get(':id')
  async getOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthTokenPayload,
  ) {
    const order = await this.ordersService.getOrderById(id, user)
    return { order }
  }

  @Patch(':id/status')
  @Roles('staff', 'admin')
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateOrderStatusDto,
  ) {
    const order = await this.ordersService.updateOrderStatus(id, body.status)
    return { order }
  }

  @Post(':id/decline')
  @HttpCode(200)
  @Roles('staff', 'admin')
  async decline(@Param('id', ParseIntPipe) id: number, @Body() body: DeclineOrderDto) {
    const order = await this.ordersService.declineOrder(id, body.reason)
    return { order }
  }
}
