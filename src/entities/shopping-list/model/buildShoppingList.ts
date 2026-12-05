import type { HomeData, Product, Section, ShoppingItem } from '@/shared/api'
import { compareTimes } from '@/shared/lib/time'
import { normalizeName, sameName } from '@/shared/lib/sameName'

interface ShoppingEntryBase {
  id: string
  key: string
  addedAt: string
  /** Если список переставляли вручную. */
  place: number | null
}

export type ShoppingEntry =
  | (ShoppingEntryBase & {
      type: 'product'
      product: Product
      section: Section | null
      /** Остались от прежних версий (теперь продукт их заменяет); уходят вместе с покупкой. */
      manualTwins: ShoppingItem[]
    })
  | (ShoppingEntryBase & {
      type: 'manual'
      item: ShoppingItem
      /** Покупка отмечает его, а не заводит второй продукт. */
      homeProduct: Product | undefined
    })

/** Общий пустой список: memo-строки без двойников не перерисовываются. */
const NO_TWINS: ShoppingItem[] = []

/**
 * Продукты с `to_buy` и ручные позиции. Продукт не копируется в список, поэтому не попадает
 * в него дважды. Переставленное — по своим местам, остальное — следом, в порядке добавления.
 * У строки отмечен двойник с тем же названием с другой стороны, чтобы покупка их сливала.
 */
export function buildShoppingList(data: HomeData): ShoppingEntry[] {
  const sectionById = new Map(data.sections.map((s) => [s.id, s]))
  const productByName = new Map<string, Product>()
  for (const product of data.products) {
    const name = normalizeName(product.name)
    if (!productByName.has(name)) productByName.set(name, product)
  }
  const itemsByName = new Map<string, ShoppingItem[]>()
  for (const item of data.shoppingItems) {
    const name = normalizeName(item.name)
    itemsByName.set(name, [...(itemsByName.get(name) ?? []), item])
  }
  const fromHome: ShoppingEntry[] = data.products
    .filter((p) => p.to_buy)
    .map((product) => ({
      type: 'product',
      id: product.id,
      key: `product:${product.id}`,
      addedAt: product.updated_at,
      place: product.shopping_order ?? null,
      product,
      section: sectionById.get(product.section_id) ?? null,
      manualTwins: itemsByName.get(normalizeName(product.name)) ?? NO_TWINS,
    }))
  const manual: ShoppingEntry[] = data.shoppingItems.map((item) => ({
    type: 'manual',
    id: item.id,
    key: `item:${item.id}`,
    addedAt: item.created_at,
    place: item.sort_order ?? null,
    item,
    homeProduct: productByName.get(normalizeName(item.name)),
  }))
  return [...fromHome, ...manual].sort(
    (a, b) => (a.place ?? Infinity) - (b.place ?? Infinity) || compareTimes(a.addedAt, b.addedAt),
  )
}

export const shoppingEntryName = (entry: ShoppingEntry): string =>
  entry.type === 'product' ? entry.product.name : entry.item.name

/** Сама редактируемая строка не в счёт. */
export function findShoppingEntryNamed(entries: ShoppingEntry[], name: string, exceptId?: string): ShoppingEntry | undefined {
  return entries.find((entry) => entry.id !== exceptId && sameName(shoppingEntryName(entry), name))
}

/** Продукт встаёт на место позиции; если он уже в списке, остаётся на своём. */
export function listOrderReplacing(entries: ShoppingEntry[], itemId: string, productId: string): string[] {
  const ids = entries.map((entry) => entry.id)
  if (ids.includes(productId)) return ids.filter((id) => id !== itemId)
  return ids.map((id) => (id === itemId ? productId : id))
}
