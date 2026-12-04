/** Поле, в которое печатают; только его фокус открывает клавиатуру. */
export function textField(target: EventTarget | null): HTMLInputElement | HTMLTextAreaElement | null {
  if (target instanceof HTMLTextAreaElement) return target.readOnly || target.disabled ? null : target
  if (!(target instanceof HTMLInputElement) || target.readOnly || target.disabled) return null
  return ['checkbox', 'radio', 'button', 'submit', 'range', 'color', 'file'].includes(target.type) ? null : target
}

/**
 * Фокус в поле шторки без прокрутки, курсор — в конец текста. Если фокус ставит iPhone, он
 * сдвигает весь экран, чтобы показать поле над клавиатурой, хотя шторка и так встанет над
 * ней (`keyboard.ts`): сначала едет экран, потом догоняет шторка. Вызывать прямо в цепочке
 * нажатия, иначе клавиатура не откроется.
 */
export function focusField(field: HTMLInputElement | HTMLTextAreaElement): void {
  field.focus({ preventScroll: true })
  try {
    field.setSelectionRange(field.value.length, field.value.length)
  } catch {
    // У полей email и number выделения нет — там курсор оставляет сам браузер.
  }
}
