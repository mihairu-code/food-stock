/**
 * Пока по приложению ходят клавишей Tab, на <html> стоит data-input="keyboard", и только тогда
 * видна обводка фокуса (base.css). Иначе браузер рисовал её и на телефоне — у поля и у кнопки,
 * на которую фокус ставит шторка.
 */
export type InputModality = 'keyboard' | 'pointer'

/** Tab и Shift+Tab — клавиатура, касание и мышь — обратно; остальные клавиши ничего не меняют. */
export function nextInputModality(current: InputModality, event: { type: string; key?: string }): InputModality {
  if (event.type === 'pointerdown') return 'pointer'
  if (event.type === 'keydown' && event.key === 'Tab') return 'keyboard'
  return current
}

export function trackInputModality(): void {
  const root = document.documentElement
  let modality: InputModality = 'pointer'
  const update = (event: KeyboardEvent | PointerEvent) => {
    const next = nextInputModality(modality, event)
    if (next === modality) return
    modality = next
    if (next === 'keyboard') root.dataset.input = 'keyboard'
    else delete root.dataset.input
  }
  // Перехват: шторка или окно подсказки могут остановить событие раньше, чем оно всплывёт.
  document.addEventListener('keydown', update, true)
  document.addEventListener('pointerdown', update, true)
}
