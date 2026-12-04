import { useMutation } from '@tanstack/react-query'
import { backend, qk, queryClient, useAction, type Household, type HouseholdPatch, type Membership } from '@/shared/api'
import { notify } from '@/shared/lib/toast'
import { useHouseholdId, useSelectHousehold, useSession } from '@/shared/session'
import { clearLastHomeLeft, markLastHomeLeft } from '../lib/lastHomeLeft'
import { markLeftHousehold, unmarkLeftHousehold } from '../lib/leftHouseholds'
import { placeMemberships } from '../lib/placeMemberships'

/** Название и аватарка дома; меняет их владелец. */
export function useUpdateHousehold() {
  const householdId = useHouseholdId()
  return useAction((patch: HouseholdPatch) => backend.updateHousehold(householdId, patch), {
    failed: 'toast.renameError',
    refresh: qk.memberships,
  })
}

/**
 * Уйти из дома самому — выйти или удалить его. Дом пропадёт из списка, и отметка не даст
 * сказать о нём «Дома больше нет в вашем списке». Если это был открытый дом, дальше
 * открывается другой; если других нет, новый пустой создаст HouseholdGate, как при первом
 * запуске. Другой дом из меню домов уходит, а открытый остаётся.
 */
function useGoneFromHousehold() {
  const { household: current, memberships, selectHousehold } = useSession()
  return async (home: Household, remove: () => Promise<void>) => {
    // Отметка — до запроса: событие Realtime о выходе может прийти раньше ответа.
    markLeftHousehold(home.id)
    try {
      await remove()
    } catch (error) {
      unmarkLeftHousehold(home.id)
      throw error
    }
    const next = memberships.find((membership) => membership.household.id !== home.id)
    if (next && home.id === current.id) selectHousehold(next.household.id)
    return { name: home.name, last: !next }
  }
}

interface LeaveRequest {
  /** Какой дом покинуть; по умолчанию — открытый. */
  home?: Household
  /** Наследник владельца общего дома. */
  heirId?: string
}

/**
 * Покинуть дом. Владелец общего дома передаёт его `heirId`; без наследника владельцем
 * станет тот, кто в доме дольше всех (решение 0027).
 */
export function useLeaveHousehold() {
  const { household: current, memberships } = useSession()
  const gone = useGoneFromHousehold()
  return useAction(
    async ({ home = current, heirId }: LeaveRequest) => {
      // Уходит из единственного дома — дальше вопрос «создать свой или вступить», а не пустой
      // дом. Отметка — до запроса: список домов может опустеть по Realtime раньше ответа.
      const onlyHome = memberships.every(({ household }) => household.id === home.id)
      if (onlyHome) markLastHomeLeft()
      try {
        const { name } = await gone(home, () => backend.leaveHousehold(home.id, heirId))
        notify('toast.leftHome', { name })
      } catch (error) {
        if (onlyHome) clearLastHomeLeft()
        throw error
      }
    },
    { refresh: qk.memberships },
  )
}

/**
 * Удалить дом со всеми данными — у всех участников (решение 0027); по умолчанию открытый.
 * Последний дом человека так «очищается»: после удаления приложение создаёт ему новый пустой.
 */
export function useDeleteHousehold() {
  const { household: current } = useSession()
  const gone = useGoneFromHousehold()
  return useAction(
    async (home: Household = current) => {
      const { name, last } = await gone(home, () => backend.deleteHousehold(home.id))
      if (last) notify('toast.homeCleared')
      else notify('toast.homeDeleted', { name })
    },
    { refresh: qk.memberships },
  )
}

/**
 * Свой порядок домов после перетаскивания в меню домов (миграция 0023). Список домов
 * меняется сразу, без ожидания сервера; если сохранить не вышло, порядок возвращается.
 */
export function useReorderHouseholds() {
  return useMutation({
    mutationFn: (householdIds: string[]) => backend.reorderHouseholds(householdIds),
    onMutate: async (householdIds) => {
      await queryClient.cancelQueries({ queryKey: qk.memberships })
      const before = queryClient.getQueryData<Membership[]>(qk.memberships)
      if (before) queryClient.setQueryData(qk.memberships, placeMemberships(before, householdIds))
      return { before }
    },
    onError: (_error, _ids, context) => {
      if (context?.before) queryClient.setQueryData(qk.memberships, context.before)
      notify('common.actionError')
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: qk.memberships }),
  })
}

interface NewHousehold {
  name: string
  icon: string
  /** Имя человека в новом доме. */
  displayName: string
}

/** Создать ещё один свой дом и сразу открыть его (решение 0027). Своих — не больше трёх. */
export function useCreateHousehold() {
  const selectHousehold = useSelectHousehold()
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
