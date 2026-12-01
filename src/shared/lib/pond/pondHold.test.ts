import { beforeEach, describe, expect, it, vi } from 'vitest'

type PondHold = typeof import('./pondHold')
let pond: PondHold

/** Микрозадачи (отложенная проверка после «отпустить») успевают выполниться. */
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

beforeEach(async () => {
  vi.resetModules()
  pond = await import('./pondHold')
})

describe('карпы ждут конца загрузки', () => {
  it('пока на экране заставка, пруда нет; ушла последняя — пруд появляется', async () => {
    const releaseAuth = pond.holdPond()
    pond.settlePond()
    expect(pond.isPondReady()).toBe(false)
    releaseAuth()
    await flush()
    expect(pond.isPondReady()).toBe(true)
  })

  it('одна заставка сменяет другую в той же отрисовке — пруд не мелькает между ними', async () => {
    const releaseAuth = pond.holdPond()
    releaseAuth()
    const releaseHome = pond.holdPond()
    await flush()
    expect(pond.isPondReady()).toBe(false)
    releaseHome()
    await flush()
    expect(pond.isPondReady()).toBe(true)
  })

  it('первый экран без заставки (приветствие) — пруд готов сразу', () => {
    pond.settlePond()
    expect(pond.isPondReady()).toBe(true)
  })

  it('появившись, пруд больше не прячется, даже если что-то снова грузится', async () => {
    pond.settlePond()
    const releaseLater = pond.holdPond()
    expect(pond.isPondReady()).toBe(true)
    releaseLater()
    releaseLater()
    await flush()
    expect(pond.isPondReady()).toBe(true)
  })
})
