import { leaveHomeText, useDeleteHousehold, useLeaveHousehold } from '@/entities/household'
import { membersQuery, queryClient } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { notify } from '@/shared/lib/toast'
import { useSession } from '@/shared/session'
import { openSheet } from '@/shared/ui'

/**
 * Дом бросили в корзину меню. Участник — «Покинуть?»; владелец общего дома — шторка с выбором
 * наследника; владелец, который один, — «Удалить?». Открытый дом в корзину не унести.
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
        ...leaveHomeText(t, home.name, false),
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
