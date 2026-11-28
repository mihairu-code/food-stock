import { backend } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { useSession } from '@/shared/session'
import { openSheet, SettingRow, SettingSelect, SettingsGroup } from '@/shared/ui'
import { LeaveHomeRow } from './LeaveHomeRow'
import { MemberRows } from './MemberRows'

/**
 * Дом и участники: название и аватарка (меняет владелец), переключатель, если домов
 * несколько, участники с приглашениями и последним — выход из дома. В демо-режиме дом
 * один и участник один: ни участников, ни выхода нет, и блок называется просто «Дом».
 */
export function HomeGroup() {
  const t = useT()
  const { household, role, memberships, selectHousehold } = useSession()
  const shared = backend.mode === 'supabase'

  return (
    <SettingsGroup label={t(shared ? 'settings.groupHomeMembers' : 'settings.groupHome')}>
      <SettingRow
        leading={<span className="emoji" aria-hidden="true">{household.icon || '🏠'}</span>}
        title={household.name}
        meta={t(role === 'owner' ? 'settings.homeMeta' : 'settings.homeName')}
        onClick={role === 'owner' ? () => openSheet({ type: 'edit-home' }) : undefined}
      />
      {memberships.length > 1 && (
        <SettingSelect
          id="home-switch"
          title={t('settings.currentHome')}
          meta={t('settings.manyHomes')}
          value={household.id}
          onChange={selectHousehold}
        >
          {memberships.map(({ household: home }) => (
            <option key={home.id} value={home.id}>
              {home.icon ? `${home.icon} ${home.name}` : home.name}
            </option>
          ))}
        </SettingSelect>
      )}
      {shared && (
        <>
          <MemberRows />
          <LeaveHomeRow />
        </>
      )}
    </SettingsGroup>
  )
}
