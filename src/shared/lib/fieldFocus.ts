/** Куда встаёт курсор, когда поле с ошибкой получает фокус: в конец текста или выделяет его весь. */
export type FieldSelection = 'end' | 'all'

/** То, что нужно от поля ввода: так функции проверяются и без браузера. */
export type FocusableField = Pick<HTMLInputElement, 'focus' | 'select' | 'setSelectionRange' | 'value' | 'animate'>

const SHAKE: Keyframe[] = [0, -7, 6, -4, 3, 0].map((x) => ({ transform: `translateX(${x}px)` }))
const SHAKE_MS = 320

/**
 * Возвращает фокус в поле и ставит курсор. Вызывать прямо в обработчике нажатия: iPhone
 * открывает клавиатуру, только если фокус поставлен в ответ на касание, а не позже.
 */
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

/** Встряхивает поле, чтобы взгляд сразу нашёл, что исправить. */
export function shakeField(field: FocusableField, reducedMotion = prefersReducedMotion()) {
  if (reducedMotion) return
  field.animate(SHAKE, { duration: SHAKE_MS, easing: 'ease-out' })
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
