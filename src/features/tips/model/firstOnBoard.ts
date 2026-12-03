import { groupProductsBySection } from '@/entities/product'
import type { Product, Section } from '@/shared/api'

/**
 * Первый продукт доски — на него встают окна обучения и советов. Сначала ищем в развёрнутых
 * разделах: продукт уже на экране, у верха, а у нового человека это и есть только что
 * добавленный. Если там подходящего нет — в свёрнутых: окно развернёт его раздел.
 */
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
