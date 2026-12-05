import type { Membership } from '@/shared/api'

/** Сначала названные по порядку, затем остальные, как стояли, — как в базе. */
export function placeMemberships(memberships: readonly Membership[], householdIds: readonly string[]): Membership[] {
  const place = new Map(householdIds.map((id, index) => [id, index]))
  const placed = memberships.filter(({ household }) => place.has(household.id))
  placed.sort((a, b) => (place.get(a.household.id) ?? 0) - (place.get(b.household.id) ?? 0))
  return [...placed, ...memberships.filter(({ household }) => !place.has(household.id))]
}
