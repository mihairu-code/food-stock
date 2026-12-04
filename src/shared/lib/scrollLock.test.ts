import { beforeEach, describe, expect, it, vi } from 'vitest'
import { lockPageScroll, scrollPageTo } from './scrollLock'

const style: Record<string, string> = {}
const scrollTo = vi.fn()
const page = { scrollY: 0, scrollTo }
vi.stubGlobal('window', page)
vi.stubGlobal('document', { body: { style } })

describe('lockPageScroll', () => {
  beforeEach(() => {
    scrollTo.mockClear()
    page.scrollY = 0
  })

  it('закрепляет страницу и возвращает её на прежнее место', () => {
    page.scrollY = 300
    const unlock = lockPageScroll()
    expect(style.position).toBe('fixed')
    expect(style.top).toBe('-300px')

    unlock()
    expect(style.position).toBe('')
    expect(scrollTo).toHaveBeenCalledWith(0, 300)
  })

  it('вложенная заморозка не сбивает место и не отпускает страницу раньше времени', () => {
    page.scrollY = 300
    const unlockSheet = lockPageScroll()
    // Страница закреплена — для браузера она уже наверху.
    page.scrollY = 0
    const unlockCoach = lockPageScroll()

    unlockSheet()
    expect(style.position).toBe('fixed')
    expect(scrollTo).not.toHaveBeenCalled()

    unlockCoach()
    expect(style.position).toBe('')
    expect(scrollTo).toHaveBeenCalledWith(0, 300)
  })

  it('повторная разморозка не снимает чужую заморозку', () => {
    const unlockFirst = lockPageScroll()
    unlockFirst()
    const unlockSecond = lockPageScroll()
    unlockFirst()
    expect(style.position).toBe('fixed')
    unlockSecond()
    expect(style.position).toBe('')
  })

  it('место, заданное во время заморозки, достаётся разморозке', () => {
    page.scrollY = 400
    const unlock = lockPageScroll()
    scrollPageTo(0)
    expect(style.top).toBe('0px')
    expect(scrollTo).not.toHaveBeenCalled()

    unlock()
    expect(scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it('без заморозки просто прокручивает', () => {
    scrollPageTo(120)
    expect(scrollTo).toHaveBeenCalledWith(0, 120)
  })
})
