import { backend, qk, queryClient, useAction, type HouseholdPatch } from '@/shared/api'
import { notify } from '@/shared/lib/toast'
import { useHouseholdId, useSession } from '@/shared/session'
import { markLeftHousehold, unmarkLeftHousehold } from '../lib/leftHouseholds'

/** Название и аватарка дома; меняет их владелец. */
export function useUpdateHousehold() {
  const householdId = useHouseholdId()
  return useAction((patch: HouseholdPatch) => backend.updateHousehold(householdId, patch), {
    failed: 'toast.renameError',
    refresh: qk.memberships,
  })
}

/**
 * Уйти из текущего дома самому — выйти или удалить его. Дом пропадёт из списка, и отметка
 * не даст сказать о нём «Дома больше нет в вашем списке». Дальше открывается другой дом;
 * если других нет, новый пустой создаст HouseholdGate, как при первом запуске.
 */
function useGoneFromHousehold() {
  const { household, memberships, selectHousehold } = useSession()
  return async (remove: () => Promise<void>) => {
    // Отметка — до запроса: событие Realtime о выходе может прийти раньше ответа.
    markLeftHousehold(household.id)
    try {
      await remove()
    } catch (error) {
      unmarkLeftHousehold(household.id)
      throw error
    }
    const next = memberships.find((membership) => membership.household.id !== household.id)
    if (next) selectHousehold(next.household.id)
    return { name: household.name, last: !next }
  }
}

/**
 * Покинуть текущий дом. Владелец общего дома передаёт его `heirId`; без наследника
 * владельцем станет тот, кто в доме дольше всех (решение 0027).
 */
export function useLeaveHousehold() {
  const { household } = useSession()
  const gone = useGoneFromHousehold()
  return useAction(
    async (heirId?: string) => {
      const { name } = await gone(() => backend.leaveHousehold(household.id, heirId))
      notify('toast.leftHome', { name })
    },
    { refresh: qk.memberships },
  )
}

/**
 * Удалить текущий дом со всеми данными — у всех участников (решение 0027). Последний дом
 * человека так «очищается»: после удаления приложение создаёт ему новый пустой.
 */
export function useDeleteHousehold() {
  const { household } = useSession()
  const gone = useGoneFromHousehold()
  return useAction(
    async () => {
      const { name, last } = await gone(() => backend.deleteHousehold(household.id))
      if (last) notify('toast.homeCleared')
      else notify('toast.homeDeleted', { name })
    },
    { refresh: qk.memberships },
  )
}

interface NewHousehold {
  name: string
  icon: string
  /** Имя человека в новом доме. */
  displayName: string
}

/** Создать ещё один свой дом и сразу открыть его (решение 0027). Своих — не больше трёх. */
export function useCreateHousehold() {
  const { selectHousehold } = useSession()
  return useAction(
    async ({ name, icon, displayName }: NewHousehold) => {
      const householdId = await backend.createHousehold(name, displayName)
      if (icon) await backend.updateHousehold(householdId, { name, icon })
      // Сначала список домов с новым, потом выбор: иначе на миг открылся бы первый дом.
      await queryClient.invalidateQueries({ queryKey: qk.memberships })
      selectHousehold(householdId)
      notify('toast.homeCreated', { name })
    },
    { refresh: qk.memberships },
  )
}
