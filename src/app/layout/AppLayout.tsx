import { useLayoutEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { closeHomeSearch, homeScrollToRemember } from '@/features/home-search'
import { HomePage } from '@/pages/home'
import { ShoppingPage } from '@/pages/shopping'
import { useHouseholdId } from '@/shared/session'
import { CoachHost } from '@/shared/ui'
import { Header } from '@/widgets/header'
import { TabBar } from '@/widgets/tab-bar'
import { CrashBoundary } from '../providers/CrashBoundary'
import { SheetHost } from '../sheets/SheetHost'
import { useTabScrollMemory } from './useTabScrollMemory'

/** Остаются в памяти, пока открыт другой экран: переключение мгновенное, прокрутка у каждой своя. */
const KEPT_TABS = [
  { path: '/', Page: HomePage },
  { path: '/shopping', Page: ShoppingPage },
] as const

const KEPT_PATHS: readonly string[] = KEPT_TABS.map((tab) => tab.path)

const scrollToRemember = (path: string) => (path === '/' ? homeScrollToRemember() : window.scrollY)

export function AppLayout() {
  const { pathname } = useLocation()
  const isKeptTab = KEPT_PATHS.includes(pathname)
  const [visitedTabs, setVisitedTabs] = useState<ReadonlySet<string>>(() => new Set([pathname]))
  if (isKeptTab && !visitedTabs.has(pathname)) setVisitedTabs(new Set(visitedTabs).add(pathname))

  // Другой дом — другие списки: поиск закрывается до отрисовки, вкладки открываются сверху.
  const householdId = useHouseholdId()
  useLayoutEffect(() => closeHomeSearch({ leavingHome: true }), [householdId])
  useTabScrollMemory(pathname, KEPT_PATHS, scrollToRemember, householdId)

  return (
    <div className="app">
      <Header />
      <main className="content">
        {KEPT_TABS.map(
          ({ path, Page }) =>
            visitedTabs.has(path) && (
              // hidden убирает спрятанную вкладку с экрана, из фокуса и от скринридера.
              <div key={path} hidden={pathname !== path}>
                <CrashBoundary place="tab">
                  <Page />
                </CrashBoundary>
              </div>
            ),
        )}
        {/* Остальные экраны строятся при каждом заходе. */}
        {!isKeptTab && (
          <div key={pathname}>
            <CrashBoundary place="tab">
              <Outlet />
            </CrashBoundary>
          </div>
        )}
      </main>
      <TabBar />
      <SheetHost />
      <CoachHost />
    </div>
  )
}
