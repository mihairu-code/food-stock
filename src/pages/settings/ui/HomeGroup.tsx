import { backend } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { useSession } from '@/shared/session'
import { openSheet, SettingRow, SettingsGroup } from '@/shared/ui'
import { DeleteHomeRow } from './DeleteHomeRow'
import { LeaveHomeRow } from './LeaveHomeRow'
import { MemberRows } from './MemberRows'

/**
 * Дом и участники: название и аватарка (меняет владелец), участники с приглашениями и
 * последними — выход из дома и его удаление. Дома переключаются в меню аватарки в шапке
 * (решение 0027). В демо-режиме дом один и участник один: ни участников, ни выхода нет,
 * и блок называется просто «Дом».
 */
export function HomeGroup() {
  const t = useT()
  const { household, role } = useSession()
  const shared = backend.mode === 'supabase'

  return (
    <SettingsGroup label={t(shared ? 'settings.groupHomeMembers' : 'settings.groupHome')}>
      <SettingRow
        leading={<span className="emoji" aria-hidden="true">{household.icon || '🏠'}</span>}
        title={household.name}
        meta={t(role === 'owner' ? 'settings.homeMeta' : 'settings.homeName')}
        onClick={role === 'owner' ? () => openSheet({ type: 'edit-home' }) : undefined}
      />
      {shared && (
        <>
          <MemberRows />
          <LeaveHomeRow />
          <DeleteHomeRow />
        </>
      )}
    </SettingsGroup>
  )
}
