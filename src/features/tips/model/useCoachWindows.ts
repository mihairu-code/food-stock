import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { useMembers } from '@/entities/member'
import { backend, type Product, type Section } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { useAppearance } from '@/shared/lib/appearance'
import { useTipEvents, useTipsEnabled } from '@/shared/lib/coach/tips'
import { completeTourStep, useTourStep } from '@/shared/lib/coach/tour'
import { useCoachOffers } from '@/shared/lib/coach/useCoachOffers'
import { daysSinceStart } from '@/shared/lib/coach/daysSinceStart'
import { useCoachClock } from '@/shared/lib/coach/useCoachClock'
import { rowActionsOnHover } from '@/shared/lib/device'
import { currentInstallTarget, isAppleBrowser } from '@/shared/lib/install/install'
import { useSession } from '@/shared/session'
import { dueCoachRequests, HOME_WINDOWS, SHOPPING_WINDOWS } from './coachRegistry'
import { firstOnBoard } from './firstOnBoard'
import { crowdedSection, staleProduct } from './tipRules'

/** Общее для окон любого экрана: обучение, советы, время и сколько дней человек с приложением. */
function useCoachBase() {
  const now = useCoachClock()
  const { user } = useSession()
  return {
    t: useT(),
    step: useTourStep(),
    tipsEnabled: useTipsEnabled(),
    now,
    days: daysSinceStart(user.createdAt, now),
    events: useTipEvents(),
  }
}

interface HomeCoachInput {
  sections: readonly Section[]
  products: readonly Product[]
  /** Данные загружены: пока идёт загрузка, подсказывать не о чем. */
  loaded: boolean
  searchOpen: boolean
  /** Лупа на экране — продуктов хватает для поиска. */
  searchShown: boolean
  /** Свёрнутые разделы: окна встают сначала на видимые продукты, а свёрнутый раздел разворачивают. */
  collapsed: readonly string[]
  expandSection: (sectionId: string) => void
  googleAvailable: boolean
  signIn: () => void
  deleteProduct: (product: Product) => void
  invite: () => void
}

/** Окна «Дома»: что из реестра сейчас уместно — решает реестр, когда показать — очередь. */
export function useHomeCoach({ sections, products, loaded, searchOpen, collapsed, ...input }: HomeCoachInput): void {
  const base = useCoachBase()
  const { pathname } = useLocation()
  const { colorSafe, minimal } = useAppearance()
  const { user, memberships, role } = useSession()
  const alone = useMembers().data?.length === 1
  const install = currentInstallTarget()

  // У того, у кого продукты уже есть (пользуется приложением давно), шаг «добавьте
  // продукт» засчитывается сам: учить там нечему.
  const count = products.length
  useEffect(() => {
    if (loaded && base.step === 1 && count > 0) completeTourStep(1)
  }, [loaded, base.step, count])

  useCoachOffers(
    dueCoachRequests(HOME_WINDOWS, {
      ...base,
      ...input,
      active: loaded && pathname === '/' && !searchOpen,
      sections,
      products,
      // Окна встают на первый продукт доски (с плюсом — для шага про плюс): он у верха
      // экрана, а у нового человека это и есть только что добавленный продукт.
      row: firstOnBoard(sections, products, collapsed),
      plus: firstOnBoard(sections, products, collapsed, (item) => !item.to_buy),
      stale: staleProduct(products, base.now),
      crowded: crowdedSection(sections, products),
      colorSafe,
      hoverActions: rowActionsOnHover(),
      minimal,
      anonymous: user.isAnonymous,
      appleBrowser: isAppleBrowser(install),
      installMethod: install?.method,
      homes: memberships.length,
      supabase: backend.mode === 'supabase',
      // Приглашает владелец; в демо-режиме приглашений нет.
      canInvite: backend.mode !== 'local' && role === 'owner' && alone,
    }),
  )
}

/** Окна «Покупок». */
export function useShoppingCoach({ entries, loaded }: { entries: number; loaded: boolean }): void {
  const base = useCoachBase()
  const { pathname } = useLocation()
  useCoachOffers(dueCoachRequests(SHOPPING_WINDOWS, { ...base, active: loaded && pathname === '/shopping', entries }))
}
