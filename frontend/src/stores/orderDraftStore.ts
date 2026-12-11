import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type {
  BowlDraft,
  BowlSummaryData,
  CreateOrderBowlItemPayload,
  CreateOrderPayload,
  Order,
  SpiceLevel,
  SummaryGroup,
  SummaryLine,
} from '@/types'
import { MAX_BOWL_LABEL_LENGTH, MAX_BOWLS, MAX_PORTIONS } from '@/constants'
import { useMenuStore } from './menuStore'

const toCents = (n: number) => Math.round(n * 100) / 100

let nextBowlSeq = 1
function createBowlId(): string {
  const id = `bowl-${nextBowlSeq}`
  nextBowlSeq += 1
  return id
}

function createEmptyBowl(): BowlDraft {
  return {
    id: createBowlId(),
    label: '',
    selectedBrothId: null,
    spiceLevel: 'medium',
    ingredientQuantities: {},
    sauceQuantities: {},
  }
}

function clampPortions(qty: number): number {
  return Math.min(MAX_PORTIONS, Math.max(0, qty))
}

function applyQuantity(
  target: Record<string, number>,
  id: string,
  qty: number,
  isAvailable: boolean,
) {
  const next = clampPortions(qty)
  const current = target[id] ?? 0
  if (!isAvailable && next > current) return // can't add sold-out items
  if (next === 0) delete target[id]
  else target[id] = next
}

export const useOrderDraftStore = defineStore('orderDraft', () => {
  const menu = useMenuStore()

  // --- chosen state ---
  const bowls = ref<BowlDraft[]>([createEmptyBowl()])
  const activeBowlIndex = ref(0)
  const cutlery = ref(false)

  // --- active bowl helper ---
  const activeBowl = computed<BowlDraft>(() => bowls.value[activeBowlIndex.value] ?? bowls.value[0]!)

  const selectedBrothId = computed(() => activeBowl.value.selectedBrothId)
  const selectedSpice = computed(() => activeBowl.value.spiceLevel)
  const activeBowlLabel = computed(() => activeBowl.value.label)
  const ingredientQuantities = computed(() => activeBowl.value.ingredientQuantities)
  const sauceQuantities = computed(() => activeBowl.value.sauceQuantities)

  // --- bowl management actions ---
  function selectBowl(index: number) {
    if (index < 0 || index >= bowls.value.length) return
    activeBowlIndex.value = index
  }

  function addBowl() {
    if (bowls.value.length >= MAX_BOWLS) return
    bowls.value.push(createEmptyBowl())
    activeBowlIndex.value = bowls.value.length - 1
  }

  function duplicateBowl(index = activeBowlIndex.value) {
    if (bowls.value.length >= MAX_BOWLS) return
    const source = bowls.value[index]
    if (!source) return

    const trimmedLabel = source.label.trim()
    const copiedLabel = trimmedLabel
      ? `${trimmedLabel} (copy)`.slice(0, MAX_BOWL_LABEL_LENGTH)
      : ''

    bowls.value.push({
      id: createBowlId(),
      label: copiedLabel,
      selectedBrothId: source.selectedBrothId,
      spiceLevel: source.spiceLevel,
      ingredientQuantities: { ...source.ingredientQuantities },
      sauceQuantities: { ...source.sauceQuantities },
    })
    activeBowlIndex.value = bowls.value.length - 1
  }

  function removeBowl(index: number) {
    if (bowls.value.length <= 1 || index < 0 || index >= bowls.value.length) return
    bowls.value.splice(index, 1)
    if (activeBowlIndex.value >= bowls.value.length) {
      activeBowlIndex.value = bowls.value.length - 1
    } else if (activeBowlIndex.value > index) {
      activeBowlIndex.value -= 1
    }
  }

  function setBowlLabel(label: string, index = activeBowlIndex.value) {
    const bowl = bowls.value[index]
    if (!bowl) return
    bowl.label = label.slice(0, MAX_BOWL_LABEL_LENGTH)
  }

  // --- active bowl item actions ---
  function selectBroth(id: string) {
    activeBowl.value.selectedBrothId = id
  }

  function setSpice(level: SpiceLevel) {
    activeBowl.value.spiceLevel = level
  }

  function setIngredientQuantity(id: string, qty: number) {
    const item = menu.ingredients.find((i) => i.id === id)
    if (!item) return
    applyQuantity(activeBowl.value.ingredientQuantities, id, qty, item.isAvailable)
  }

  function setSauceQuantity(id: string, qty: number) {
    const item = menu.sauces.find((s) => s.id === id)
    if (!item) return
    applyQuantity(activeBowl.value.sauceQuantities, id, qty, item.isAvailable)
  }

  function setCutlery(value: boolean) {
    cutlery.value = value
  }

  function reset() {
    bowls.value = [createEmptyBowl()]
    activeBowlIndex.value = 0
    cutlery.value = false
  }

  // --- derived per-bowl & order-level summaries ---
  function buildBowlSummary(bowl: BowlDraft, index: number): BowlSummaryData {
    const broth = menu.broths.find((b) => b.id === bowl.selectedBrothId) ?? null
    const chosenIngredients = menu.ingredients
      .filter((i) => (bowl.ingredientQuantities[i.id] ?? 0) > 0)
      .map((i) => ({ item: i, quantity: bowl.ingredientQuantities[i.id]! }))
    const chosenSauces = menu.sauces
      .filter((s) => (bowl.sauceQuantities[s.id] ?? 0) > 0)
      .map((s) => ({ item: s, quantity: bowl.sauceQuantities[s.id]! }))

    const bowlLines: SummaryLine[] = []
    if (broth) {
      bowlLines.push({
        id: broth.id,
        name: `${broth.name} broth base`,
        quantity: 1,
        price: broth.price,
      })
    }
    for (const { item, quantity } of chosenIngredients) {
      bowlLines.push({
        id: item.id,
        name: item.name,
        quantity,
        price: toCents(item.price * quantity),
      })
    }

    const sauceLines: SummaryLine[] = chosenSauces.map(({ item, quantity }) => ({
      id: item.id,
      name: item.name,
      quantity,
      price: toCents(item.price * quantity),
    }))

    const bowlGroups: SummaryGroup[] = []
    if (bowlLines.length) {
      bowlGroups.push({
        id: 'bowl',
        title: 'Malatang bowl',
        subtotal: toCents(bowlLines.reduce((sum, l) => sum + l.price, 0)),
        lines: bowlLines,
      })
    }
    if (sauceLines.length) {
      bowlGroups.push({
        id: 'sauce',
        title: 'Custom sauce',
        subtotal: toCents(sauceLines.reduce((sum, l) => sum + l.price, 0)),
        lines: sauceLines,
      })
    }

    const subtotal = toCents(bowlGroups.reduce((sum, g) => sum + g.subtotal, 0))

    const foundAllergens = new Set<string>()
    broth?.allergens.forEach((a) => foundAllergens.add(a))
    chosenIngredients.forEach(({ item }) => item.allergens.forEach((a) => foundAllergens.add(a)))
    chosenSauces.forEach(({ item }) => item.allergens.forEach((a) => foundAllergens.add(a)))

    return {
      id: bowl.id,
      bowlNumber: index + 1,
      label: bowl.label,
      spiceLevel: bowl.spiceLevel,
      groups: bowlGroups,
      subtotal,
      allergens: [...foundAllergens].sort(),
      hasValidBroth: broth !== null && broth.isAvailable,
    }
  }

  const bowlSummaries = computed<BowlSummaryData[]>(() =>
    bowls.value.map((bowl, index) => buildBowlSummary(bowl, index)),
  )

  const selectedBroth = computed(
    () => menu.broths.find((b) => b.id === activeBowl.value.selectedBrothId) ?? null,
  )

  const selectedIngredients = computed(() =>
    menu.ingredients
      .filter((i) => (activeBowl.value.ingredientQuantities[i.id] ?? 0) > 0)
      .map((i) => ({ item: i, quantity: activeBowl.value.ingredientQuantities[i.id]! })),
  )

  const selectedSauces = computed(() =>
    menu.sauces
      .filter((s) => (activeBowl.value.sauceQuantities[s.id] ?? 0) > 0)
      .map((s) => ({ item: s, quantity: activeBowl.value.sauceQuantities[s.id]! })),
  )

  const groups = computed<SummaryGroup[]>(
    () => bowlSummaries.value[activeBowlIndex.value]?.groups ?? [],
  )

  const bowlCount = computed(() => bowls.value.length)
  const canAddBowl = computed(() => bowls.value.length < MAX_BOWLS)

  const total = computed(() =>
    toCents(bowlSummaries.value.reduce((sum, b) => sum + b.subtotal, 0)),
  )

  const allergens = computed(() => {
    const found = new Set<string>()
    bowlSummaries.value.forEach((b) => b.allergens.forEach((a) => found.add(a)))
    return [...found].sort()
  })

  const incompleteBowlNumbers = computed(() =>
    bowlSummaries.value.filter((b) => !b.hasValidBroth).map((b) => b.bowlNumber),
  )

  const canReview = computed(
    () => bowlSummaries.value.length > 0 && bowlSummaries.value.every((b) => b.hasValidBroth),
  )

  /**
   * Serializes the multi-bowl draft to match the backend `POST /api/orders` contract
   * (`{ cutlery, bowls: [{ label?, spiceLevel, items }] }`).
   */
  function toCreateOrderPayload(): CreateOrderPayload {
    return {
      cutlery: cutlery.value,
      bowls: bowls.value.map((bowl) => {
        const items: CreateOrderBowlItemPayload[] = []
        if (bowl.selectedBrothId) {
          items.push({ ingredientId: bowl.selectedBrothId, quantity: 1 })
        }
        for (const [ingredientId, quantity] of Object.entries(bowl.ingredientQuantities)) {
          if (quantity > 0) items.push({ ingredientId, quantity })
        }
        for (const [ingredientId, quantity] of Object.entries(bowl.sauceQuantities)) {
          if (quantity > 0) items.push({ ingredientId, quantity })
        }

        const trimmedLabel = bowl.label.trim()
        return {
          ...(trimmedLabel ? { label: trimmedLabel } : {}),
          spiceLevel: bowl.spiceLevel,
          items,
        }
      }),
    }
  }

  /**
   * Restores all bowls and order-level cutlery from an existing (e.g. declined) order
   * so the customer can edit and resubmit without reopening the old order.
   */
  function restoreFromOrder(order: Order) {
    cutlery.value = order.cutlery
    activeBowlIndex.value = 0

    const sortedBowls = [...order.bowls]
      .sort((a, b) => a.bowlNumber - b.bowlNumber)
      .slice(0, MAX_BOWLS)

    if (!sortedBowls.length) {
      bowls.value = [createEmptyBowl()]
      return
    }

    bowls.value = sortedBowls.map((bowl) => {
      let selectedBrothId: string | null = null
      const ingredientQuantities: Record<string, number> = {}
      const sauceQuantities: Record<string, number> = {}

      for (const item of bowl.items) {
        if (item.category === 'broth') {
          selectedBrothId = item.ingredientId
        } else if (item.category === 'sauce') {
          const qty = clampPortions(item.quantity)
          if (qty > 0) sauceQuantities[item.ingredientId] = qty
        } else {
          const qty = clampPortions(item.quantity)
          if (qty > 0) ingredientQuantities[item.ingredientId] = qty
        }
      }

      return {
        id: createBowlId(),
        label: (bowl.label ?? '').slice(0, MAX_BOWL_LABEL_LENGTH),
        selectedBrothId,
        spiceLevel: bowl.spiceLevel,
        ingredientQuantities,
        sauceQuantities,
      }
    })
  }

  return {
    bowls,
    activeBowlIndex,
    activeBowl,
    activeBowlLabel,
    selectedBrothId,
    selectedSpice,
    ingredientQuantities,
    sauceQuantities,
    cutlery,
    selectBowl,
    addBowl,
    duplicateBowl,
    removeBowl,
    setBowlLabel,
    selectBroth,
    setSpice,
    setIngredientQuantity,
    setSauceQuantity,
    setCutlery,
    reset,
    restoreFromOrder,
    selectedBroth,
    selectedIngredients,
    selectedSauces,
    groups,
    bowlSummaries,
    bowlCount,
    canAddBowl,
    total,
    allergens,
    incompleteBowlNumbers,
    canReview,
    toCreateOrderPayload,
  }
})
