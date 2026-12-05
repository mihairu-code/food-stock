import { useLayoutEffect, useState } from 'react'
import { scrollPageTo } from '@/shared/lib/scrollLock'

/**
 * Своя прокрутка у каждой вкладки в памяти; остальные экраны открываются сверху.
 * Положение старого экрана запоминается при первом рендере после перехода: к событию scroll
 * старый экран уже спрятан и прокрутка подрезана под новую высоту.
 * `scrollOf` — что запомнить вместо текущей прокрутки (у «Дома» с поиском — место до поиска).
 * `scope` — открытый дом: сменился — места забываются.
 */
export function useTabScrollMemory(
  pathname: string,
  keptPaths: readonly string[],
  scrollOf: (path: string) => number,
  scope: string,
): void {
  const [positions] = useState(() => new Map<string, number>())
  const [shownPath, setShownPath] = useState(pathname)
  const [shownScope, setShownScope] = useState(scope)

  if (shownScope !== scope) {
    positions.clear()
    setShownScope(scope)
  } else if (shownPath !== pathname) {
    positions.set(shownPath, scrollOf(shownPath))
  }
  if (shownPath !== pathname) setShownPath(pathname)

  // До отрисовки: экран сразу появляется на своём месте, без кадра в чужой прокрутке.
  useLayoutEffect(() => {
    // Под открытой шторкой страница заморожена, и место достанется разморозке.
    scrollPageTo(keptPaths.includes(pathname) ? (positions.get(pathname) ?? 0) : 0)
  }, [pathname, scope, keptPaths, positions])
}
