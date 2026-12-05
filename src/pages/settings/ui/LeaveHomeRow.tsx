import { leaveHomeText, useLeaveHousehold } from '@/entities/household'
import { useMembers } from '@/entities/member'
import { useT } from '@/shared/i18n'
import { useSession } from '@/shared/session'
import { openSheet, SettingRow } from '@/shared/ui'

/** Единственному участнику не видна: вместо неё — «Удалить дом» или «Очистить дом». */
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
      // Дом единственный — после выхода экран «Домов пока нет».
      ...leaveHomeText(t, household.name, memberships.length === 1),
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
