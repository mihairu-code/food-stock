import { useSyncExternalStore } from 'react'

/** Шаг между кружками, rem: с запасом под подпись, но не больше, чем позволяет ширина. */
const STEP_MAX = 4.75
/** Подписи под кружками домов — только если шаг не уже этого: иначе они налезут друг на друга. */
const LABEL_STEP_MIN = 4
/** Колонка приложения (как .app), поля шапки и аватарка, rem. */
const COLUMN_MAX = 30
const SIDE = 1.5
const AVATAR = 2.75

const subscribe = (onChange: () => void) => {
  window.addEventListener('resize', onChange)
  return () => window.removeEventListener('resize', onChange)
}
const remSize = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
/** Ширина колонки в rem: она же и шрифт, если в браузере выбран крупный текст. */
const columnRem = () => Math.min(window.innerWidth / remSize(), COLUMN_MAX)

/**
 * Помещаются ли подписи под кружками других домов. Дома выезжают влево от аватарки: чем
 * их больше и чем уже экран, тем плотнее кружки, и подписи пропадают. «+» и кнопка-ссылка
 * стоят ниже, через полный шаг друг от друга, — их подписи помещаются всегда.
 */
export function useMenuFit(homes: number): { labels: boolean } {
  const column = useSyncExternalStore(subscribe, columnRem, () => COLUMN_MAX)
  const step = Math.min(STEP_MAX, (column - 2 * SIDE - AVATAR) / Math.max(homes, 1))
  return { labels: step >= LABEL_STEP_MIN }
}
