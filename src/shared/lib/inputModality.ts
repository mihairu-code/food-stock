/**
 * Чем человек сейчас ходит по приложению: клавишей Tab или пальцем и мышью. Пока по нему
 * ходят с клавиатуры, на <html> стоит data-input="keyboard", и только тогда кнопки и строки
 * в фокусе обводятся (app/styles/base.css). Браузер сам показывал обводку и на телефоне:
 * у поля при касании, у кнопки, на которую фокус ставят шторка или окно подсказки.
 */
export type InputModality = 'keyboard' | 'pointer'

/** Tab и Shift+Tab переключают на клавиатуру, касание и мышь — обратно. Остальные клавиши ничего не меняют. */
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
