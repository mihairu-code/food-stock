import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSwipeReveal } from './swipeReveal'

/** Отскок строки на место — BOUNCE_MS в SwipeRow. */
const SETTLE_MS = 380

describe('кнопки под строкой свайпа', () => {
  let revealed: boolean
  let reveal: ReturnType<typeof createSwipeReveal>

  beforeEach(() => {
    vi.useFakeTimers()
    revealed = false
    reveal = createSwipeReveal((next) => (revealed = next), SETTLE_MS)
  })

  afterEach(() => {
    reveal.dispose()
    vi.useRealTimers()
  })

  it('закрытая строка прячет кнопки, когда доедет на место', () => {
    reveal.show()
    reveal.hideAfterSettle()
    vi.advanceTimersByTime(SETTLE_MS - 1)
    expect(revealed).toBe(true)
    vi.advanceTimersByTime(1)
    expect(revealed).toBe(false)
  })

  it('короткий свайп и сразу длинный: кнопки не пропадают посреди второго', () => {
    // Первый свайп не дотянули — строка поехала назад.
    reveal.show()
    reveal.hideAfterSettle()
    // Через 100 мс начат второй, его ведут дольше, чем идёт отскок.
    vi.advanceTimersByTime(100)
    reveal.show()
    vi.advanceTimersByTime(SETTLE_MS * 2)
    expect(revealed).toBe(true)
  })

  it('открытую строку закрыли касанием и сразу свайпнули: кнопки на месте', () => {
    reveal.show() // строка открыта
    reveal.hideAfterSettle() // касание закрыло
    vi.advanceTimersByTime(50)
    reveal.show() // новый свайп
    vi.advanceTimersByTime(SETTLE_MS)
    expect(revealed).toBe(true)
  })

  it('второй свайп тоже не дотянули — кнопки прячутся по его отскоку, а не по первому', () => {
    reveal.show()
    reveal.hideAfterSettle()
    vi.advanceTimersByTime(200)
    reveal.show()
    reveal.hideAfterSettle()
    vi.advanceTimersByTime(SETTLE_MS - 1)
    expect(revealed).toBe(true)
    vi.advanceTimersByTime(1)
    expect(revealed).toBe(false)
  })

  it('строка исчезла — отложенное скрытие не срабатывает', () => {
    reveal.show()
    reveal.hideAfterSettle()
    reveal.dispose()
    vi.advanceTimersByTime(SETTLE_MS)
    expect(revealed).toBe(true)
  })
})
