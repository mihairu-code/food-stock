import { useEffect, type RefObject } from 'react'
import { keyboardCanOverlay } from '@/shared/lib/keyboard'
import { focusField, textField } from './focusField'

/** Палец сдвинулся больше этого — это прокрутка или стягивание шторки, а не нажатие. */
const TAP_SLOP = 10

/**
 * Нажатие на поле в шторке, пока клавиатура закрыта, обрабатывается здесь: фокус ставится
 * вручную, без прокрутки (`focusField`), как в поле поиска, — иначе iPhone сдвинет экран.
 *
 * Пока клавиатура открыта, нажатия остаются браузеру: он ставит курсор туда, куда нажали.
 * Там, где клавиатура ложится поверх (Android, VirtualKeyboard API), экран и так не едет.
 */
export function useFocusFieldOnTap(dialog: RefObject<HTMLDialogElement | null>): void {
  useEffect(() => {
    const element = dialog.current
    if (!element || keyboardCanOverlay()) return
    let startX = 0
    let startY = 0
    /** Как далеко палец уходил от начала: шторку могли потянуть и вернуть на место. */
    let farthest = 0

    function rememberStart(event: TouchEvent) {
      const touch = event.touches[0]
      startX = touch?.clientX ?? 0
      startY = touch?.clientY ?? 0
      farthest = 0
    }

    function noteMove(event: TouchEvent) {
      const touch = event.touches[0]
      if (touch) farthest = Math.max(farthest, Math.hypot(touch.clientX - startX, touch.clientY - startY))
    }

    function focusOnTap(event: TouchEvent) {
      if (event.touches.length > 0 || document.documentElement.hasAttribute('data-keyboard')) return
      const field = textField(event.target)
      if (!field || farthest > TAP_SLOP) return
      event.preventDefault()
      // Шторка, открываясь, уже могла поставить фокус в поле, но клавиатуру так не открыть:
      // фокус должен прийти от нажатия. Поэтому сперва снять его.
      if (document.activeElement === field) field.blur()
      focusField(field)
    }

    element.addEventListener('touchstart', rememberStart, { passive: true })
    element.addEventListener('touchmove', noteMove, { passive: true })
    element.addEventListener('touchend', focusOnTap)
    return () => {
      element.removeEventListener('touchstart', rememberStart)
      element.removeEventListener('touchmove', noteMove)
      element.removeEventListener('touchend', focusOnTap)
    }
  }, [dialog])
}
