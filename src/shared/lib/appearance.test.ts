import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const BACKGROUND_KEY = 'home-stock:background'

function fakeStorage() {
  const items = new Map<string, string>()
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  }
}

let storage = fakeStorage()
let root: { dataset: Record<string, string>; toggleAttribute: () => void }

/** Новый запуск приложения: модуль загружается заново, хранилище устройства остаётся. */
async function launch() {
  vi.resetModules()
  root = { dataset: {}, toggleAttribute: () => {} }
  vi.stubGlobal('document', { documentElement: root, querySelector: () => null, querySelectorAll: () => [] })
  const appearance = await import('./appearance')
  appearance.startAppearance()
  return appearance
}

beforeEach(() => {
  storage = fakeStorage()
  vi.stubGlobal('localStorage', storage)
  vi.stubGlobal('window', { matchMedia: () => ({ matches: false, addEventListener: () => {} }) })
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '#f7f6f2' }))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('фон', () => {
  it('по умолчанию — карпы, и атрибут на <html> ставится сразу', async () => {
    const appearance = await launch()
    expect(appearance.BACKGROUNDS).toEqual(['koi', 'dots', 'plain'])
    expect(root.dataset.background).toBe('koi')
  })

  it('выбор сохраняется на устройстве и действует при следующем запуске', async () => {
    const first = await launch()
    first.setBackground('dots')
    expect(root.dataset.background).toBe('dots')
    expect(storage.getItem(BACKGROUND_KEY)).toBe('dots')

    await launch()
    expect(root.dataset.background).toBe('dots')
  })

  it('карпы — значение по умолчанию: ключ не хранится', async () => {
    const appearance = await launch()
    appearance.setBackground('plain')
    appearance.setBackground('koi')
    expect(storage.getItem(BACKGROUND_KEY)).toBeNull()
    expect(root.dataset.background).toBe('koi')
  })

  it('битое значение в хранилище — карпы', async () => {
    storage.setItem(BACKGROUND_KEY, 'bento')
    await launch()
    expect(root.dataset.background).toBe('koi')
  })
})
