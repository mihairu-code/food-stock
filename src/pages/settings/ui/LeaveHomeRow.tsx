import { useLeaveHousehold } from '@/entities/household'
import { useMembers } from '@/entities/member'
import { useT } from '@/shared/i18n'
import { useSession } from '@/shared/session'
import { openSheet, SettingRow } from '@/shared/ui'

/**
 * «Покинуть дом» (решения 0022 и 0027). Единственному участнику строка не видна: уходить ему
 * некуда, вместо неё — «Удалить дом» или «Очистить дом». Владелец, уходя, выбирает наследника.
 */
export function LeaveHomeRow() {
  const t = useT()
  const { household, role, memberships } = useSession()
  const members = useMembers().data ?? []
  const leave = useLeaveHousehold()

  if (members.length < 2) return null

  function confirmLeave() {
    if (role === 'owner') {
      openSheet({ type: 'leave-home' })
      return
    }
    openSheet({
      type: 'confirm',
      title: t('confirm.leaveTitle', { home: household.name }),
      // Дом единственный — после выхода экран «Домов пока нет» (дополнение к 0027).
      description: t(memberships.length === 1 ? 'confirm.leaveLastText' : 'confirm.leaveText'),
      confirmLabel: t('confirm.leave'),
      onConfirm: () => leave.mutate({}),
    })
  }

  return (
    <SettingRow
      danger
      title={t('settings.leaveHome')}
      meta={t('settings.leaveHomeMeta')}
      disabled={leave.isPending}
      onClick={confirmLeave}
    />
  )
}
