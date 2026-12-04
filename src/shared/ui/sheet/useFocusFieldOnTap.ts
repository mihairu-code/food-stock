import { useEffect, type RefObject } from 'react'
import { keyboardCanOverlay } from '@/shared/lib/keyboard'

/** Палец сдвинулся больше этого — это прокрутка или стягивание шторки, а не нажатие. */
const TAP_SLOP = 10

/** Поле, в которое печатают; только его фокус открывает клавиатуру. */
function textField(target: EventTarget | null): HTMLInputElement | HTMLTextAreaElement | null {
  if (target instanceof HTMLTextAreaElement) return target.readOnly || target.disabled ? null : target
  if (!(target instanceof HTMLInputElement) || target.readOnly || target.disabled) return null
  return ['checkbox', 'radio', 'button', 'submit', 'range', 'color', 'file'].includes(target.type) ? null : target
}

/** Курсор — в конец текста, как после обычного нажатия по полю с текстом. */
function caretToEnd(field: HTMLInputElement | HTMLTextAreaElement) {
  try {
    field.setSelectionRange(field.value.length, field.value.length)
  } catch {
    // У полей email и number выделения нет — там курсор оставляет сам браузер.
  }
}

/**
 * Нажатие на поле в шторке, пока клавиатура закрыта, обрабатывается здесь. Если фокус
 * поставит iPhone, он сдвинет весь экран, чтобы показать поле над клавиатурой, хотя
 * шторка и так встанет над ней (`keyboard.ts`). Сначала едет экран, потом догоняет шторка,
 * отсюда и тряска. Поэтому фокус ставится вручную, без прокрутки, как в поле поиска.
 * Вызывать его нужно прямо в обработчике нажатия, иначе клавиатура не откроется.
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
      field.focus({ preventScroll: true })
      caretToEnd(field)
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
