import type { Membership } from '@/shared/api'

/**
 * Дома в новом порядке после перетаскивания: сначала названные по порядку, затем
 * остальные, как стояли. Так ведёт себя и база (миграция 0023): дом без места — в конце.
 */
export function placeMemberships(memberships: readonly Membership[], householdIds: readonly string[]): Membership[] {
  const place = new Map(householdIds.map((id, index) => [id, index]))
  const placed = memberships.filter(({ household }) => place.has(household.id))
  placed.sort((a, b) => (place.get(a.household.id) ?? 0) - (place.get(b.household.id) ?? 0))
  return [...placed, ...memberships.filter(({ household }) => !place.has(household.id))]
}
