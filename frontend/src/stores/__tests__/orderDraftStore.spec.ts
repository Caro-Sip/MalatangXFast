import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { MAX_BOWLS, MAX_BOWL_LABEL_LENGTH, MAX_PORTIONS } from '@/constants'
import { broths, ingredients, sauces } from '@/test/fixtures/menu'
import { useMenuStore } from '../menuStore'
import { useOrderDraftStore } from '../orderDraftStore'

describe('orderDraftStore (multi-bowl)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    const menu = useMenuStore()
    menu.broths = broths
    menu.ingredients = ingredients
    menu.sauces = sauces
  })

  it('initializes with 1 empty bowl', () => {
    const draft = useOrderDraftStore()
    expect(draft.bowlCount).toBe(1)
    expect(draft.activeBowlIndex).toBe(0)
    expect(draft.canReview).toBe(false)
    expect(draft.total).toBe(0)
    expect(draft.incompleteBowlNumbers).toEqual([1])
  })

  it('adds bowls up to MAX_BOWLS and enforces the cap', () => {
    const draft = useOrderDraftStore()
    for (let i = 1; i < MAX_BOWLS; i++) {
      expect(draft.canAddBowl).toBe(true)
      draft.addBowl()
    }
    expect(draft.bowlCount).toBe(MAX_BOWLS)
    expect(draft.canAddBowl).toBe(false)
    expect(draft.activeBowlIndex).toBe(MAX_BOWLS - 1)

    // Extra addBowl is a no-op
    draft.addBowl()
    expect(draft.bowlCount).toBe(MAX_BOWLS)
  })

  it('keeps broth, spice level, label, ingredients, and sauces isolated per bowl', () => {
    const draft = useOrderDraftStore()
    draft.setBowlLabel("Sokha's bowl")
    draft.selectBroth('mala')
    draft.setSpice('extra-hot')
    draft.setIngredientQuantity('chicken', 1)
    draft.setSauceQuantity('sesame', 1)

    draft.addBowl()
    expect(draft.activeBowlIndex).toBe(1)
    expect(draft.selectedBrothId).toBeNull()
    expect(draft.selectedSpice).toBe('medium')

    draft.setBowlLabel("Friend's mild")
    draft.selectBroth('tomato')
    draft.setSpice('mild')
    draft.setIngredientQuantity('glass-noodles', 2)
    draft.setSauceQuantity('peanut', 1)

    // Bowl 0 retains its own state
    draft.selectBowl(0)
    expect(draft.selectedBrothId).toBe('mala')
    expect(draft.selectedSpice).toBe('extra-hot')
    expect(draft.activeBowlLabel).toBe("Sokha's bowl")
    expect(draft.ingredientQuantities).toEqual({ chicken: 1 })
    expect(draft.sauceQuantities).toEqual({ sesame: 1 })

    // Bowl 1 retains its own state
    draft.selectBowl(1)
    expect(draft.selectedBrothId).toBe('tomato')
    expect(draft.selectedSpice).toBe('mild')
    expect(draft.activeBowlLabel).toBe("Friend's mild")
    expect(draft.ingredientQuantities).toEqual({ 'glass-noodles': 2 })
    expect(draft.sauceQuantities).toEqual({ peanut: 1 })
  })

  it('duplicates a bowl cleanly and removes bowls while clamping activeBowlIndex', () => {
    const draft = useOrderDraftStore()
    draft.setBowlLabel('Original')
    draft.selectBroth('mala')
    draft.setSpice('hot')
    draft.setIngredientQuantity('bok-choy', 2)
    draft.setSauceQuantity('chili-oil', 1)

    draft.duplicateBowl(0)
    expect(draft.bowlCount).toBe(2)
    expect(draft.activeBowlIndex).toBe(1)
    expect(draft.activeBowlLabel).toBe('Original (copy)')
    expect(draft.selectedBrothId).toBe('mala')
    expect(draft.selectedSpice).toBe('hot')

    // Mutating the duplicate does not affect the original
    draft.setIngredientQuantity('bok-choy', 4)
    draft.selectBowl(0)
    expect(draft.ingredientQuantities['bok-choy']).toBe(2)

    // Removing last bowl clamps activeBowlIndex
    draft.selectBowl(1)
    draft.removeBowl(1)
    expect(draft.bowlCount).toBe(1)
    expect(draft.activeBowlIndex).toBe(0)

    // Cannot remove the only remaining bowl
    draft.removeBowl(0)
    expect(draft.bowlCount).toBe(1)

    // Label length is capped at MAX_BOWL_LABEL_LENGTH
    draft.setBowlLabel('x'.repeat(MAX_BOWL_LABEL_LENGTH + 20))
    expect(draft.activeBowlLabel.length).toBe(MAX_BOWL_LABEL_LENGTH)
  })

  it('enforces sold-out ingredient guard and MAX_PORTIONS clamping', () => {
    const draft = useOrderDraftStore()
    draft.setIngredientQuantity('beef', 1) // beef is isAvailable: false
    expect(draft.ingredientQuantities.beef).toBeUndefined()

    draft.setIngredientQuantity('bok-choy', MAX_PORTIONS + 3)
    expect(draft.ingredientQuantities['bok-choy']).toBe(MAX_PORTIONS)

    draft.setSauceQuantity('sesame', -2)
    expect(draft.sauceQuantities.sesame).toBeUndefined()
  })

  it('computes per-bowl subtotals, order total, allergens, and canReview', () => {
    const draft = useOrderDraftStore()

    // Bowl 1: mala (1.25) + chicken (1.00) + 2x bok-choy (0.50) + sesame (0.15) = 2.90
    // Allergens: sesame, soy, wheat
    draft.selectBroth('mala')
    draft.setIngredientQuantity('chicken', 1)
    draft.setIngredientQuantity('bok-choy', 2)
    draft.setSauceQuantity('sesame', 1)
    expect(draft.canReview).toBe(true)

    // Adding an incomplete Bowl 2 disables canReview until it gets a broth
    draft.addBowl()
    expect(draft.canReview).toBe(false)
    expect(draft.incompleteBowlNumbers).toEqual([2])

    // Bowl 2: tomato (1.25) + glass-noodles (0.50) + peanut (0.15) = 1.90
    // Allergens: peanut
    draft.selectBroth('tomato')
    draft.setIngredientQuantity('glass-noodles', 1)
    draft.setSauceQuantity('peanut', 1)

    expect(draft.canReview).toBe(true)
    expect(draft.incompleteBowlNumbers).toEqual([])
    expect(draft.bowlSummaries[0]!.subtotal).toBe(2.9)
    expect(draft.bowlSummaries[0]!.allergens).toEqual(['sesame', 'soy', 'wheat'])
    expect(draft.bowlSummaries[1]!.subtotal).toBe(1.9)
    expect(draft.bowlSummaries[1]!.allergens).toEqual(['peanut'])
    expect(draft.total).toBe(4.8)
    expect(draft.allergens).toEqual(['peanut', 'sesame', 'soy', 'wheat'])
  })

  it('serializes to the backend POST /api/orders payload contract', () => {
    const draft = useOrderDraftStore()
    draft.setCutlery(true)
    draft.setBowlLabel('  Mine  ')
    draft.selectBroth('mala')
    draft.setSpice('extra-hot')
    draft.setIngredientQuantity('chicken', 1)
    draft.setSauceQuantity('sesame', 1)

    draft.addBowl()
    draft.selectBroth('clear')
    draft.setSpice('mild')
    draft.setIngredientQuantity('tofu', 2)

    expect(draft.toCreateOrderPayload()).toEqual({
      cutlery: true,
      bowls: [
        {
          label: 'Mine',
          spiceLevel: 'extra-hot',
          items: [
            { ingredientId: 'mala', quantity: 1 },
            { ingredientId: 'chicken', quantity: 1 },
            { ingredientId: 'sesame', quantity: 1 },
          ],
        },
        {
          spiceLevel: 'mild',
          items: [
            { ingredientId: 'clear', quantity: 1 },
            { ingredientId: 'tofu', quantity: 2 },
          ],
        },
      ],
    })
  })

  it('restores multi-bowl draft state from an existing order', () => {
    const draft = useOrderDraftStore()
    draft.restoreFromOrder({
      id: 1048,
      customerId: 1,
      status: 'declined',
      cutlery: true,
      totalPrice: 4.8,
      bowlCount: 2,
      pickupName: 'Sokha',
      pickupEmail: 'sokha@example.com',
      pickupPhone: '012-345-678',
      allergens: ['peanut', 'sesame', 'soy', 'wheat'],
      createdAt: '2026-12-14T12:00:00.000Z',
      updatedAt: '2026-12-14T12:00:00.000Z',
      bowls: [
        {
          id: 1,
          orderId: 1048,
          bowlNumber: 1,
          label: 'Mine',
          spiceLevel: 'hot',
          subtotalPrice: 2.9,
          allergens: ['sesame', 'soy', 'wheat'],
          items: [
            {
              id: 1,
              bowlId: 1,
              ingredientId: 'mala',
              name: 'Mala',
              category: 'broth',
              quantity: 1,
              unitPrice: 1.25,
            },
            {
              id: 2,
              bowlId: 1,
              ingredientId: 'chicken',
              name: 'Chicken',
              category: 'meat',
              quantity: 1,
              unitPrice: 1.0,
            },
            {
              id: 3,
              bowlId: 1,
              ingredientId: 'sesame',
              name: 'Sesame sauce',
              category: 'sauce',
              quantity: 1,
              unitPrice: 0.15,
            },
          ],
        },
        {
          id: 2,
          orderId: 1048,
          bowlNumber: 2,
          spiceLevel: 'mild',
          subtotalPrice: 1.75,
          allergens: [],
          items: [
            {
              id: 4,
              bowlId: 2,
              ingredientId: 'clear',
              name: 'Clear',
              category: 'broth',
              quantity: 1,
              unitPrice: 1.0,
            },
            {
              id: 5,
              bowlId: 2,
              ingredientId: 'tofu',
              name: 'Tofu',
              category: 'veg',
              quantity: 2,
              unitPrice: 0.4,
            },
          ],
        },
      ],
    })

    expect(draft.bowlCount).toBe(2)
    expect(draft.activeBowlIndex).toBe(0)
    expect(draft.cutlery).toBe(true)
    expect(draft.bowls[0]!.label).toBe('Mine')
    expect(draft.bowls[0]!.selectedBrothId).toBe('mala')
    expect(draft.bowls[0]!.spiceLevel).toBe('hot')
    expect(draft.bowls[0]!.ingredientQuantities).toEqual({ chicken: 1 })
    expect(draft.bowls[0]!.sauceQuantities).toEqual({ sesame: 1 })
    expect(draft.bowls[1]!.label).toBe('')
    expect(draft.bowls[1]!.selectedBrothId).toBe('clear')
    expect(draft.bowls[1]!.ingredientQuantities).toEqual({ tofu: 2 })
  })
})
