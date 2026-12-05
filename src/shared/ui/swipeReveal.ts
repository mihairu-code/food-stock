/**
 * Видимость кнопок под строкой свайпа. Закрытая строка прячет их, только доехав на место;
 * новый свайп отменяет ждущее скрытие, иначе таймер прятал бы кнопки посреди жеста.
 */
export function createSwipeReveal(setRevealed: (revealed: boolean) => void, settleMs: number) {
  let hideTimer: ReturnType<typeof setTimeout> | undefined

  const cancelHide = () => {
    clearTimeout(hideTimer)
    hideTimer = undefined
  }

  return {
    show() {
      cancelHide()
      setRevealed(true)
    },
    hideAfterSettle() {
      cancelHide()
      hideTimer = setTimeout(() => {
        hideTimer = undefined
        setRevealed(false)
      }, settleMs)
    },
    hide() {
      cancelHide()
      setRevealed(false)
    },
    dispose: cancelHide,
  }
}
