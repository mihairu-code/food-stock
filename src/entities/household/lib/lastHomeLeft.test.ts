import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const KEY = 'home-stock:last-home-left'

function fakeStorage() {
  const items = new Map<string, string>()
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  }
}

let storage = fakeStorage()

/** Новый запуск приложения: модуль загружается заново, хранилище устройства остаётся. */
async function launch() {
  vi.resetModules()
  return import('./lastHomeLeft')
}

beforeEach(() => {
  storage = fakeStorage()
  vi.stubGlobal('localStorage', storage)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('отметка «домов не осталось»', () => {
  it('по умолчанию её нет: первый дом создаётся сам', async () => {
    const marker = await launch()
    expect(marker.isLastHomeLeft()).toBe(false)
  })

  it('переживает перезапуск: вопрос «создать или вступить» не пропадает после перезагрузки', async () => {
    const first = await launch()
    first.markLastHomeLeft()
    expect(storage.getItem(KEY)).toBe('on')
    const second = await launch()
    expect(second.isLastHomeLeft()).toBe(true)
  })

  it('снимается, когда дом снова есть, и ключ стирается', async () => {
    const marker = await launch()
    marker.markLastHomeLeft()
    marker.clearLastHomeLeft()
    expect(marker.isLastHomeLeft()).toBe(false)
    expect(storage.getItem(KEY)).toBeNull()
  })
})
