import type { Product } from '@/shared/api'
import { compareTimes } from '@/shared/lib/time'
import { findNamed } from '@/shared/lib/sameName'

/** Переставленные — по своим местам, остальные — после них, по времени добавления. */
const byPlace = (a: Product, b: Product) =>
  (a.sort_order ?? Infinity) - (b.sort_order ?? Infinity) || compareTimes(a.created_at, b.created_at)

export function groupProductsBySection(products: Product[]): Map<string, Product[]> {
  const groups = new Map<string, Product[]>()
  for (const product of [...products].sort(byPlace)) {
    const group = groups.get(product.section_id)
    if (group) group.push(product)
    else groups.set(product.section_id, [product])
  }
  return groups
}

/** Сам редактируемый продукт не в счёт. */
export const findProductNamed = (products: Product[], name: string, exceptId?: string): Product | undefined =>
  findNamed(products, name, exceptId)
