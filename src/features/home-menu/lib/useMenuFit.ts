import { useSyncExternalStore } from 'react'
import { useT } from '@/shared/i18n'

/** Шаг между кружками, rem: с запасом под подпись, но не больше, чем позволяет ширина. */
const STEP_MAX = 4.75
/** Подписи под кружками домов — только если шаг не уже этого: иначе они налезут друг на друга. */
const LABEL_STEP_MIN = 4
/** Колонка приложения (как .app), поля шапки и аватарка, rem. */
const COLUMN_MAX = 30
const SIDE = 1.5
const AVATAR = 2.75
/** Подпись — шрифт 0.75rem, средняя ширина буквы ≈ 0.6 em, плюс поля пилюли. */
const LABEL_CHAR = 0.75 * 0.6
const LABEL_PADDING = 1

const subscribe = (onChange: () => void) => {
  window.addEventListener('resize', onChange)
  return () => window.removeEventListener('resize', onChange)
}
const remSize = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
/** Ширина колонки в rem: она же и шрифт, если в браузере выбран крупный текст. */
const columnRem = () => Math.min(window.innerWidth / remSize(), COLUMN_MAX)

export interface MenuFit {
  /** Подписи под кружками других домов. */
  labels: boolean
  /** Подпись под «+»: полная («Новый дом»), короткая («Создать») или никакой. */
  plusLabel: 'long' | 'short' | null
}

/**
 * Что помещается в меню домов на этом экране. Дома выезжают влево от аватарки: чем их
 * больше и чем уже экран, тем плотнее кружки, и подписи пропадают. «+» стоит под
 * аватаркой, у правого края: его подпись должна поместиться между центром кружка и краем.
 */
export function useMenuFit(homes: number): MenuFit {
  const t = useT()
  const column = useSyncExternalStore(subscribe, columnRem, () => COLUMN_MAX)
  const step = Math.min(STEP_MAX, (column - 2 * SIDE - AVATAR) / Math.max(homes, 1))
  // От центра «+» до края экрана — поле шапки и половина аватарки; подпись стоит по центру.
  const room = 2 * (SIDE + AVATAR / 2)
  const width = (text: string) => text.length * LABEL_CHAR + LABEL_PADDING
  const plusLabel =
    width(t('homeMenu.add')) <= room ? 'long' : width(t('homeMenu.addShort')) <= room ? 'short' : null
  return { labels: step >= LABEL_STEP_MIN, plusLabel }
}
