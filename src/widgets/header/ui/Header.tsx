import { UserRound } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { HomeMenu } from '@/features/home-menu'
import { useMembers } from '@/entities/member'
import { backend } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { useSession } from '@/shared/session'
import { memberInitials, titleKey } from '../lib/headerText'

/**
 * Шапка: дом и число участников, под ними аватарка дома с меню домов (решение 0027) и
 * заголовок экрана. На «Доме» заголовок только для скринридера: название дома и так сверху.
 */
export function Header() {
  const t = useT()
  const { household } = useSession()
  const { pathname } = useLocation()
  const members = useMembers().data
  const initials = memberInitials(members ?? [])
  const title = titleKey(pathname)
  // Аватарка дома; пока её не выбрали — инициалы участников.
  const face = household.icon || initials || <UserRound size={18} aria-hidden="true" />

  return (
    <header className="header">
      <p className="kicker">
        {household.name} · {t('n.members', { count: members?.length ?? 1 })}
      </p>
      <div className="header-row">
        {backend.mode === 'supabase' ? (
          <HomeMenu face={face} />
        ) : (
          // В демо-режиме дом один: аватарка ведёт в настройки, как раньше.
          <Link className="avatar" to="/settings" data-icon={Boolean(household.icon)} aria-label={t('header.settingsLink')}>
            {face}
          </Link>
        )}
        <h1 className={title === 'title.home' ? 'sr-only' : undefined}>{t(title)}</h1>
      </div>
    </header>
  )
}
