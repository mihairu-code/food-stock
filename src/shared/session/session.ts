import { createContext, useContext } from 'react'
import type { Household, Membership, Role, User } from '@/shared/api'

export interface Session {
  user: User
  household: Household
  role: Role
  memberships: Membership[]
  selectHousehold: (householdId: string) => void
}

export const SessionContext = createContext<Session | null>(null)

export function useSession(): Session {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession вызван вне HouseholdGate')
  return session
}

export const useHouseholdId = (): string => useSession().household.id

/**
 * Открыть дом на этом устройстве. Доступно и тогда, когда дома ещё нет: на экране «Домов
 * пока нет» новый или чужой дом открывается так же, как из меню домов.
 */
export const SelectHouseholdContext = createContext<((householdId: string) => void) | null>(null)

export function useSelectHousehold(): (householdId: string) => void {
  const select = useContext(SelectHouseholdContext)
  if (!select) throw new Error('useSelectHousehold вызван вне HouseholdGate')
  return select
}
