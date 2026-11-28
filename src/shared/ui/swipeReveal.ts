/**
 * Когда видны кнопки под строкой свайпа. Они видны, пока строку тянут или она открыта;
 * закрытая строка прячет их, только доехав на место после отскока. Новый свайп отменяет
 * ждущее скрытие: иначе таймер от прошлого закрытия прятал кнопки посреди жеста — вместе
 * с красной полосой удаления.
 */
export function createSwipeReveal(setRevealed: (revealed: boolean) => void, settleMs: number) {
  let hideTimer: ReturnType<typeof setTimeout> | undefined

  const cancelHide = () => {
    clearTimeout(hideTimer)
    hideTimer = undefined
  }

  return {
    /** Строку повели пальцем или открыли: кнопки видны, ждущее скрытие отменяется. */
    show() {
      cancelHide()
      setRevealed(true)
    },
    /** Строка поехала на место: кнопки спрячутся, когда она доедет. */
    hideAfterSettle() {
      cancelHide()
      hideTimer = setTimeout(() => {
        hideTimer = undefined
        setRevealed(false)
      }, settleMs)
    },
    /** Спрятать сразу: строка уже стоит на месте. */
    hide() {
      cancelHide()
      setRevealed(false)
    },
    /** Строка исчезла — ждущее скрытие больше некому выполнять. */
    dispose: cancelHide,
  }
}
