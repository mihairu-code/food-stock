import { afterEach, describe, expect, it, vi } from 'vitest'
import { readStored, readStoredJson, writeStored } from './storage'

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  }
}

const broken = {
  getItem: () => {
    throw new Error('SecurityError')
  },
  setItem: () => {
    throw new Error('QuotaExceededError')
  },
  removeItem: () => {
    throw new Error('SecurityError')
  },
}

afterEach(() => vi.unstubAllGlobals())

describe('хранилище на устройстве', () => {
  it('пишет, читает и стирает', () => {
    vi.stubGlobal('localStorage', memoryStorage())
    writeStored('k', 'v')
    expect(readStored('k')).toBe('v')
    writeStored('k', null)
    expect(readStored('k')).toBeNull()
  })

  it('битый JSON и пустой ключ — null', () => {
    vi.stubGlobal('localStorage', memoryStorage())
    expect(readStoredJson('k')).toBeNull()
    writeStored('k', '{oops')
    expect(readStoredJson('k')).toBeNull()
    writeStored('k', '["a"]')
    expect(readStoredJson('k')).toEqual(['a'])
  })

  it('недоступное хранилище не роняет приложение', () => {
    vi.stubGlobal('localStorage', broken)
    expect(readStored('k')).toBeNull()
    expect(readStoredJson('k')).toBeNull()
    expect(() => writeStored('k', 'v')).not.toThrow()
    expect(() => writeStored('k', null)).not.toThrow()
  })
})
