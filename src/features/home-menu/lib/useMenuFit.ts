import { useSyncExternalStore } from 'react'

/** rem: с запасом под подпись. */
const STEP_MAX = 4.75
/** Уже этого подписи налезут друг на друга. */
const LABEL_STEP_MIN = 4
/** Колонка приложения (как .app), rem. */
const COLUMN_MAX = 30
const SIDE = 1.5
const AVATAR = 2.75

const subscribe = (onChange: () => void) => {
  window.addEventListener('resize', onChange)
  return () => window.removeEventListener('resize', onChange)
}
const remSize = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
/** Она же и шрифт, если в браузере выбран крупный текст. */
const columnRem = () => Math.min(window.innerWidth / remSize(), COLUMN_MAX)

/** Чем больше домов и чем уже экран, тем плотнее кружки, и подписи пропадают. У «+» и кнопки-ссылки они помещаются всегда. */
export function useMenuFit(homes: number): { labels: boolean } {
  const column = useSyncExternalStore(subscribe, columnRem, () => COLUMN_MAX)
  const step = Math.min(STEP_MAX, (column - 2 * SIDE - AVATAR) / Math.max(homes, 1))
  return { labels: step >= LABEL_STEP_MIN }
}
