import { prefersReducedMotion } from './device'

export type FieldSelection = 'end' | 'all'

/** Так функции проверяются без браузера. */
export type FocusableField = Pick<HTMLInputElement, 'focus' | 'select' | 'setSelectionRange' | 'value' | 'animate'>

const SHAKE: Keyframe[] = [0, -7, 6, -4, 3, 0].map((x) => ({ transform: `translateX(${x}px)` }))
const SHAKE_MS = 320

/** Вызывать в обработчике нажатия: iPhone открывает клавиатуру, только если фокус пришёл от касания. */
export function focusField(field: FocusableField, selection: FieldSelection) {
  field.focus()
  if (selection === 'all') {
    field.select()
    return
  }
  try {
    field.setSelectionRange(field.value.length, field.value.length)
  } catch {
    // у полей вроде email курсор не ставится — фокуса достаточно
  }
}

export function shakeField(field: FocusableField, reducedMotion = prefersReducedMotion()) {
  if (reducedMotion) return
  field.animate(SHAKE, { duration: SHAKE_MS, easing: 'ease-out' })
}
