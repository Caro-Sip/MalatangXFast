import type { BowlSummaryData, Order, OrderStatus, SummaryGroup, SummaryLine } from '@/types'

export type BadgeTone = 'neutral' | 'info' | 'warning' | 'success' | 'danger'

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready: 'Ready for pickup',
  collected: 'Collected',
  declined: 'Declined',
}

export const STATUS_TONES: Record<OrderStatus, BadgeTone> = {
  pending: 'danger',
  accepted: 'neutral',
  preparing: 'warning',
  ready: 'success',
  collected: 'info',
  declined: 'danger',
}

export interface NextAction {
  label: string
  nextStatus: OrderStatus | null
  emphasis?: boolean
}

const NEXT_ACTION_MAP: Record<OrderStatus, NextAction | null> = {
  pending: { label: 'View receipt', nextStatus: null },
  accepted: { label: 'Start preparing', nextStatus: 'preparing' },
  preparing: { label: 'Mark ready', nextStatus: 'ready', emphasis: true },
  ready: { label: 'Mark collected', nextStatus: 'collected' },
  collected: null,
  declined: null,
}

export function nextActionFor(status: OrderStatus): NextAction | null {
  return NEXT_ACTION_MAP[status]
}

const toCents = (n: number) => Math.round(n * 100) / 100

export function orderToBowlSummaries(order: Order): BowlSummaryData[] {
  return [...order.bowls]
    .sort((a, b) => a.bowlNumber - b.bowlNumber)
    .map((bowl) => {
      const bowlLines: SummaryLine[] = []
      const sauceLines: SummaryLine[] = []

      for (const item of bowl.items) {
        const line: SummaryLine = {
          id: item.ingredientId,
          name: item.category === 'broth' ? `${item.name} broth base` : item.name,
          quantity: item.quantity,
          price: toCents(item.unitPrice * item.quantity),
        }
        if (item.category === 'sauce') sauceLines.push(line)
        else bowlLines.push(line)
      }

      const groups: SummaryGroup[] = []
      if (bowlLines.length) {
        groups.push({
          id: 'bowl',
          title: 'Malatang bowl',
          subtotal: toCents(bowlLines.reduce((sum, l) => sum + l.price, 0)),
          lines: bowlLines,
        })
      }
      if (sauceLines.length) {
        groups.push({
          id: 'sauce',
          title: 'Custom sauce',
          subtotal: toCents(sauceLines.reduce((sum, l) => sum + l.price, 0)),
          lines: sauceLines,
        })
      }

      return {
        id: String(bowl.id),
        bowlNumber: bowl.bowlNumber,
        label: bowl.label ?? '',
        spiceLevel: bowl.spiceLevel,
        groups,
        subtotal: bowl.subtotalPrice,
        allergens: bowl.allergens,
        hasValidBroth: true,
      }
    })
}
