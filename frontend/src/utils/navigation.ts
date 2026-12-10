import type { UserRole } from '@/types'

export interface UserMenuItem {
  label: string
  to: string
}

export function menuItemsFor(
  role: UserRole | null,
  latestOrderId?: number | null,
): UserMenuItem[] {
  switch (role) {
    case 'customer': {
      const items: UserMenuItem[] = [{ label: 'Build bowls', to: '/build' }]
      if (latestOrderId) {
        items.push({ label: 'Current order', to: `/orders/${latestOrderId}` })
      }
      return items
    }
    case 'staff':
      return [{ label: 'Order queue', to: '/staff/orders' }]
    case 'admin':
      return [
        { label: 'Inventory', to: '/admin/inventory' },
        { label: 'Users', to: '/admin/users' },
        { label: 'Order queue', to: '/staff/orders' },
      ]
    default:
      return []
  }
}
