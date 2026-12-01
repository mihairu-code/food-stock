import { UserRound } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { HomeMenu } from '@/features/home-menu'
import { useMembers } from '@/entities/member'
import { backend } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { useSession } from '@/shared/session'
import { memberInitials, titleKey } from '../lib/headerText'

/**
 * Шапка (решение 0027): заголовок экрана слева, аватарка дома с меню домов справа. На «Доме»
 * заголовок — название самого дома, а над ним число участников; на других вкладках —
 * название вкладки, а над ним «Дом · участники», чтобы было видно, в каком ты доме.
 */
export function Header() {
  const t = useT()
  const { household } = useSession()
  const { pathname } = useLocation()
  const members = useMembers().data
  const initials = memberInitials(members ?? [])
  const title = titleKey(pathname)
  const count = t('n.members', { count: members?.length ?? 1 })
  // Аватарка дома; пока её не выбрали — инициалы участников.
  const face = household.icon || initials || <UserRound size={18} aria-hidden="true" />

  return (
    <header className="header">
      <p className="kicker">{title ? `${household.name} · ${count}` : count}</p>
      <div className="header-row">
        <h1>{title ? t(title) : household.name}</h1>
        {backend.mode === 'supabase' ? (
          <HomeMenu face={face} />
        ) : (
          // В демо-режиме дом один: аватарка ведёт в настройки, как раньше.
          <Link className="avatar" to="/settings" data-icon={Boolean(household.icon)} aria-label={t('header.settingsLink')}>
            {face}
          </Link>
        )}
      </div>
    </header>
  )
}
