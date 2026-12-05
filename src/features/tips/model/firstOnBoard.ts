import { groupProductsBySection } from '@/entities/product'
import type { Product, Section } from '@/shared/api'

/** Сначала в развёрнутых разделах (продукт у верха экрана), затем в свёрнутых — окно развернёт раздел. */
export function firstOnBoard(
  sections: readonly Section[],
  products: readonly Product[],
  collapsed: readonly string[],
  fits: (product: Product) => boolean = () => true,
): Product | undefined {
  const groups = groupProductsBySection([...products])
  const expanded = sections.filter((section) => !collapsed.includes(section.id))
  const folded = sections.filter((section) => collapsed.includes(section.id))
  for (const section of [...expanded, ...folded]) {
    const found = groups.get(section.id)?.find(fits)
    if (found) return found
  }
  return undefined
}
