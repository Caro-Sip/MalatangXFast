import {
  Body,
  Controller,
  Delete,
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
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { Roles } from '../common/decorators/roles.decorator'
import { JwtAuthGuard, type AuthTokenPayload } from '../common/guards/jwt-auth.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { CreateUserDto, UpdateUserDto } from './users.dto'
import { UsersService } from './users.service'

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class UsersController {
  constructor(@Inject(UsersService) private readonly usersService: UsersService) {}

  @Get()
  async list(@Query('search') search?: string) {
    const users = await this.usersService.listUsers(search)
    return { users }
  }

  @Post()
  async create(@Body() body: CreateUserDto) {
    const user = await this.usersService.createUser(body)
    return { user }
  }

  @Patch(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateUserDto) {
    const user = await this.usersService.updateUser(id, body)
    return { user }
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actingUser: AuthTokenPayload,
  ) {
    await this.usersService.deleteUser(id, actingUser.userId)
  }
}
