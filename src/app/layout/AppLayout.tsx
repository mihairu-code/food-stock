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

/**
 * Вкладки, которые остаются в памяти, пока открыт другой экран: переключение между ними
 * мгновенное, без пересборки списков и без мигания, а прокрутка у каждой своя — как
 * в системной панели вкладок. Вкладка появляется в памяти при первом заходе на неё.
 */
const KEPT_TABS = [
  { path: '/', Page: HomePage },
  { path: '/shopping', Page: ShoppingPage },
] as const

const KEPT_PATHS: readonly string[] = KEPT_TABS.map((tab) => tab.path)

const scrollToRemember = (path: string) => (path === '/' ? homeScrollToRemember() : window.scrollY)

/** Каркас всех экранов: заголовок, содержимое, вкладки и общее место для шторок и окон подсказок. */
export function AppLayout() {
  const { pathname } = useLocation()
  const isKeptTab = KEPT_PATHS.includes(pathname)
  const [visitedTabs, setVisitedTabs] = useState<ReadonlySet<string>>(() => new Set([pathname]))
  if (isKeptTab && !visitedTabs.has(pathname)) setVisitedTabs(new Set(visitedTabs).add(pathname))

  // Другой дом — другие списки: поиск по прежнему закрывается до отрисовки, а вкладки
  // открываются сверху (прокрутку поиск не трогает — её сбрасывает память вкладок).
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
                {/* Упала вкладка — заголовок и меню остаются, можно уйти на другую. */}
                <CrashBoundary place="tab">
                  <Page />
                </CrashBoundary>
              </div>
            ),
        )}
        {/* Остальные экраны (настройки, разделы) строятся при каждом заходе, как обычно. */}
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
