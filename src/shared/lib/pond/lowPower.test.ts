import { afterEach, describe, expect, it, vi } from 'vitest'
import { isBatteryLow, isFrameRateThrottled, watchLowPower } from './lowPower'

/** Браузер с батареей и экраном заданной частоты; кадры и таймеры — поддельные. */
function fakeDevice({ level = 1, charging = false, frameMs = 1000 / 60 } = {}) {
  vi.useFakeTimers()
  const listeners = new Map<string, () => void>()
  const battery = {
    level,
    charging,
    addEventListener: (type: string, listener: () => void) => void listeners.set(type, listener),
    removeEventListener: (type: string) => void listeners.delete(type),
  }
  vi.stubGlobal('navigator', { getBattery: () => Promise.resolve(battery) })
  vi.stubGlobal('window', { setTimeout, clearTimeout })
  let now = 0
  const screen = { frameMs }
  vi.stubGlobal('requestAnimationFrame', (run: (time: number) => void) =>
    setTimeout(() => run((now += screen.frameMs)), screen.frameMs),
  )
  vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id))
  const changeBattery = (next: Partial<typeof battery>) => {
    Object.assign(battery, next)
    for (const listener of listeners.values()) listener()
  }
  return { screen, changeBattery }
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('когда карпам замереть', () => {
  it('заряд 20 % и меньше без зарядки — низкий', () => {
    expect(isBatteryLow({ level: 0.2, charging: false })).toBe(true)
    expect(isBatteryLow({ level: 0.2, charging: true })).toBe(false)
    expect(isBatteryLow({ level: 0.5, charging: false })).toBe(false)
  })

  it('энергосбережение узнаётся по 30 кадрам браузера в секунду, а не по паре долгих кадров', () => {
    expect(isFrameRateThrottled(Array(30).fill(1000 / 30))).toBe(true)
    expect(isFrameRateThrottled(Array(30).fill(1000 / 60))).toBe(false)
    expect(isFrameRateThrottled([...Array(25).fill(1000 / 60), ...Array(5).fill(200)])).toBe(false)
  })

  it('низкий заряд замораживает пруд, зарядка возвращает', async () => {
    const device = fakeDevice({ level: 0.15 })
    const changes: boolean[] = []
    const stop = watchLowPower((low) => changes.push(low))
    await vi.advanceTimersByTimeAsync(0)
    expect(changes).toEqual([true])
    device.changeBattery({ charging: true })
    expect(changes).toEqual([true, false])
    stop()
  })

  it('режим энергосбережения замораживает пруд, выключенный — возвращает', async () => {
    const device = fakeDevice({ frameMs: 1000 / 30 })
    const changes: boolean[] = []
    const stop = watchLowPower((low) => changes.push(low))
    await vi.advanceTimersByTimeAsync(5000)
    expect(changes).toEqual([true])
    device.screen.frameMs = 1000 / 60
    await vi.advanceTimersByTimeAsync(32000)
    expect(changes).toEqual([true, false])
    stop()
  })

  it('обычный телефон с зарядом — карпы плывут, лишних сообщений нет', async () => {
    fakeDevice()
    const changes: boolean[] = []
    const stop = watchLowPower((low) => changes.push(low))
    await vi.advanceTimersByTimeAsync(70000)
    expect(changes).toEqual([])
    stop()
  })
})
