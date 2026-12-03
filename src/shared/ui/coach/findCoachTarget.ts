/**
 * Элемент под вырезом: первый видимый с этим data-coach. Спрятанная вкладка не в счёт (у
 * неё нет размеров), строки свёрнутого раздела — тоже: размеры у них есть, но они в inert.
 */
export function findCoachTarget(name: string | undefined): HTMLElement | null {
  if (!name) return null
  for (const element of document.querySelectorAll<HTMLElement>(`[data-coach="${name}"]`)) {
    if (element.getClientRects().length > 0 && !element.closest('[inert]')) return element
  }
  return null
}

/**
 * Элемент ещё едет: раздел над ним разворачивается (CSS-переход у него или у предка).
 * Окно, открытое в этот момент, прокрутило бы к месту, откуда строка тут же уедет.
 */
export function isMoving(element: HTMLElement): boolean {
  for (let node: Element | null = element; node; node = node.parentElement) {
    if (node.getAnimations().some((animation) => animation instanceof CSSTransition && animation.playState === 'running')) {
      return true
    }
  }
  return false
}
