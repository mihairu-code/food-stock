import { useDeleteHousehold, useLeaveHousehold } from '@/entities/household'
import { membersQuery, queryClient } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { notify } from '@/shared/lib/toast'
import { useSession } from '@/shared/session'
import { openSheet } from '@/shared/ui'

/**
 * Дом бросили в корзину меню домов. Что дальше — по роли, как в настройках (решение 0027),
 * но для дома, который сейчас не открыт:
 * - участник — «Покинуть „…“?»;
 * - владелец общего дома — уйти можно только с наследником: окно с выбором;
 * - владелец, который в доме один, — «Удалить „…“?».
 * Последний дом сюда не попадает: открытый дом — сама аватарка, его в корзину не унести.
 */
export function useTrashHome() {
  const t = useT()
  const { memberships } = useSession()
  const leave = useLeaveHousehold()
  const remove = useDeleteHousehold()

  return async (householdId: string) => {
    const membership = memberships.find(({ household }) => household.id === householdId)
    if (!membership) return
    const home = membership.household

    if (membership.role === 'member') {
      openSheet({
        type: 'confirm',
        title: t('confirm.leaveTitle', { home: home.name }),
        description: t('confirm.leaveText'),
        confirmLabel: t('confirm.leave'),
        onConfirm: () => leave.mutate({ home }),
      })
      return
    }

    // Участников обычно уже запросил старт перетаскивания.
    const members = await queryClient.fetchQuery(membersQuery(home.id)).catch(() => null)
    if (!members) {
      notify('common.actionError')
      return
    }
    if (members.length > 1) {
      openSheet({ type: 'leave-home', home })
      return
    }
    openSheet({
      type: 'confirm',
      title: t('confirm.deleteHomeTitle', { home: home.name }),
      description: t('confirm.deleteOtherHomeText'),
      confirmLabel: t('confirm.deleteHome'),
      onConfirm: () => remove.mutate(home),
    })
  }
}
