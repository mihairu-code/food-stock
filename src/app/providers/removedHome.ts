import type { Membership } from '@/shared/api'

export interface ShownHome {
  id: string
  name: string
}

/** Открытый дом пропал из свежего списка — участника удалили (свой выход не в счёт). */
export function removedHome(
  shown: ShownHome | null,
  list: readonly Membership[],
  leftSelf: (householdId: string) => boolean,
): ShownHome | null {
  if (!shown || leftSelf(shown.id)) return null
  return list.some((membership) => membership.household.id === shown.id) ? null : shown
}
