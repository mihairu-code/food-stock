import { useLayoutEffect, useState } from 'react'
import { scrollPageTo } from '@/shared/lib/scrollLock'

/**
 * Своя прокрутка у каждой вкладки, которая остаётся в памяти: вернулся на «Дом» — он
 * там, где его оставили, даже если «Покупки» короче и браузер прижал бы прокрутку.
 * Остальные экраны открываются сверху.
 *
 * Положение старого экрана запоминается при первом рендере после перехода: страница
 * в этот момент ещё прежняя, и её прокрутка не тронута. Событие scroll для этого не
 * годится — к нему старый экран уже спрятан и прокрутка подрезана под новую высоту.
 *
 * `scrollOf` — что запомнить за экран вместо текущей прокрутки (у «Дома» с открытым
 * поиском — место до поиска: поиск закроется, и вернуться надо к полному списку).
 *
 * `scope` — чьё содержимое на вкладках (открытый дом). Сменился — списки другие, места от
 * прежних ни к чему: все забываются, и экран открывается сверху.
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
    // Через scrollPageTo: под открытой шторкой страница заморожена, и место достанется разморозке.
    scrollPageTo(keptPaths.includes(pathname) ? (positions.get(pathname) ?? 0) : 0)
  }, [pathname, scope, keptPaths, positions])
}
