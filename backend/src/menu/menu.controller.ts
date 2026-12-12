import { Body, Controller, Get, Inject, Param, Patch, Post, Query, UseGuards } from '@nestjs/common'
import type { IngredientCategory } from '@prisma/client'
import { Roles } from '../common/decorators/roles.decorator'
import { AppError } from '../common/errors'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { CATEGORIES, CreateIngredientDto, SetAvailabilityDto, UpdateIngredientDto } from './menu.dto'
import { MenuService } from './menu.service'

@Controller()
export class MenuController {
  constructor(@Inject(MenuService) private readonly menuService: MenuService) {}

  @Get('menu')
  async getMenu() {
    return this.menuService.getGroupedMenu()
  }

  @Get('ingredients')
  async listIngredients(@Query('category') category?: string) {
    if (category !== undefined && !CATEGORIES.includes(category as IngredientCategory)) {
      throw new AppError(400, 'validation_error', `Invalid category: ${category}`)
    }
    const items = await this.menuService.listIngredients(category as IngredientCategory | undefined)
    return { ingredients: items }
  }

  @Get('ingredients/:id')
  async getIngredient(@Param('id') id: string) {
    const ingredient = await this.menuService.getIngredientById(id)
    return { ingredient }
  }

  @Post('ingredients')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async createIngredient(@Body() body: CreateIngredientDto) {
    const ingredient = await this.menuService.createIngredient(body)
    return { ingredient }
  }

  @Patch('ingredients/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async updateIngredient(@Param('id') id: string, @Body() body: UpdateIngredientDto) {
    const ingredient = await this.menuService.updateIngredient(id, body)
    return { ingredient }
  }

  @Patch('ingredients/:id/availability')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async setAvailability(@Param('id') id: string, @Body() body: SetAvailabilityDto) {
    const ingredient = await this.menuService.setIngredientAvailability(id, body.isAvailable)
    return { ingredient }
  }
}
