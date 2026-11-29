import { afterEach, describe, expect, it, vi } from 'vitest'
import { runKoiPond } from './runKoiPond'

/** Окружение браузера, в котором пруд рисует на поддельный холст и считает кадры. */
function fakeBrowser({ reduced = false, installed = false, battery = 1, width = 390, height = 844 } = {}) {
  const frames = new Map<number, (now: number) => void>()
  let nextFrame = 1
  let paints = 0
  const context = {
    createImageData: (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
    putImageData: () => void paints++,
  }
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => context,
    getBoundingClientRect: () => ({ width, height }),
  } as unknown as HTMLCanvasElement
  const listeners = () => ({ addEventListener: vi.fn(), removeEventListener: vi.fn() })
  const page = { documentElement: {}, hidden: false, ...listeners() }

  const matchMedia = (query: string) => ({
    matches: query.includes('reduced-motion') ? reduced : query.includes('standalone') && installed,
    ...listeners(),
  })
  vi.stubGlobal('window', { innerWidth: width, innerHeight: height, matchMedia, setTimeout, clearTimeout, ...listeners() })
  vi.stubGlobal('navigator', {
    getBattery: () => Promise.resolve({ level: battery, charging: false, ...listeners() }),
  })
  vi.stubGlobal('document', page)
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '' }))
  vi.stubGlobal('MutationObserver', class {
    observe() {}
    disconnect() {}
  })
  vi.stubGlobal('requestAnimationFrame', (run: (now: number) => void) => {
    frames.set(nextFrame, run)
    return nextFrame++
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))

  let now = 0
  /** Прокручивает секунду браузерных кадров по 60 в секунду. */
  const playSecond = () => {
    for (let i = 0; i < 60; i++) {
      now += 1000 / 60
      const pending = [...frames.entries()]
      frames.clear()
      for (const [, run] of pending) run(now)
    }
  }
  /** Вкладку спрятали или вернули: браузер сообщает об этом событием visibilitychange. */
  const setHidden = (hidden: boolean) => {
    page.hidden = hidden
    for (const [type, listener] of page.addEventListener.mock.calls) if (type === 'visibilitychange') listener()
  }
  return { canvas, playSecond, setHidden, paints: () => paints, scheduled: () => frames.size }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('кадры пруда', () => {
  it('плывёт 30 кадров в секунду, а не на каждый кадр браузера', () => {
    const browser = fakeBrowser()
    const stop = runKoiPond(browser.canvas, 1)
    expect(browser.paints()).toBe(1)
    browser.playSecond()
    expect(browser.paints()).toBeGreaterThanOrEqual(29)
    expect(browser.paints()).toBeLessThanOrEqual(32)
    stop()
  })

  it('при «Уменьшить движение» — один неподвижный кадр', () => {
    const browser = fakeBrowser({ reduced: true })
    const stop = runKoiPond(browser.canvas, 1)
    expect(browser.scheduled()).toBe(0)
    browser.playSecond()
    expect(browser.paints()).toBe(1)
    stop()
  })

  it('на скрытой вкладке кадры не считаются, на видимой пруд плывёт дальше', () => {
    const browser = fakeBrowser()
    const stop = runKoiPond(browser.canvas, 1)
    browser.setHidden(true)
    expect(browser.scheduled()).toBe(0)
    const painted = browser.paints()
    browser.playSecond()
    expect(browser.paints()).toBe(painted)
    browser.setHidden(false)
    browser.playSecond()
    expect(browser.paints()).toBeGreaterThan(painted + 25)
    stop()
  })

  it('в установленном приложении при низком заряде карпы замирают', async () => {
    const browser = fakeBrowser({ installed: true, battery: 0.1 })
    const stop = runKoiPond(browser.canvas, 1)
    await Promise.resolve()
    await Promise.resolve()
    const painted = browser.paints()
    browser.playSecond()
    expect(browser.paints()).toBe(painted)
    stop()
  })

  it('во вкладке браузера заряд не проверяется: карпы плывут', async () => {
    const browser = fakeBrowser({ battery: 0.1 })
    const stop = runKoiPond(browser.canvas, 1)
    await Promise.resolve()
    await Promise.resolve()
    browser.playSecond()
    expect(browser.paints()).toBeGreaterThan(25)
    stop()
  })

  it('окно без размера не роняет пруд и приложение', () => {
    const browser = fakeBrowser({ width: 0, height: 0 })
    expect(() => runKoiPond(browser.canvas, 1)).not.toThrow()
    expect(browser.paints()).toBe(0)
  })

  it('остановленный пруд кадров больше не считает', () => {
    const browser = fakeBrowser()
    const stop = runKoiPond(browser.canvas, 1)
    browser.playSecond()
    stop()
    const painted = browser.paints()
    expect(browser.scheduled()).toBe(0)
    browser.playSecond()
    expect(browser.paints()).toBe(painted)
  })
})
