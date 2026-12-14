import type { Menu } from '@/types'
import { apiRequest } from './http'

export async function fetchMenu(): Promise<Menu> {
  const data = await apiRequest<Menu>('GET', '/menu')
  return {
    broths: data.broths ?? [],
    ingredients: data.ingredients ?? [],
    sauces: data.sauces ?? [],
  }
}
