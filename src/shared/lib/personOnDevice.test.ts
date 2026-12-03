/// <reference types="node" />
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { forgetPersonOnDevice, PERSON_KEYS } from './personOnDevice'

/** Ключи про само устройство: вид, язык, подсказки, демо-данные. После выхода они остаются. */
const DEVICE_KEYS = [
  'home-stock:accent',
  'home-stock:app-icon',
  'home-stock:background',
  'home-stock:coach-seen',
  'home-stock:coach-snoozed',
  'home-stock:color-safe',
  'home-stock:dot-place',
  'home-stock:feature-last',
  'home-stock:first-seen',
  'home-stock:koi-seed',
  'home-stock:lang',
  'home-stock:local:v1',
  'home-stock:minimal',
  'home-stock:theme',
  'home-stock:tip-events',
  'home-stock:tip-last',
  'home-stock:tips',
  'home-stock:tour',
]

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sourceFiles(path)
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : []
  })
}

describe('личное на устройстве', () => {
  it('каждый ключ localStorage в коде отнесён к человеку или к устройству', () => {
    const root = join(import.meta.dirname, '../..')
    const used = new Set(
      [...sourceFiles(root).flatMap((file) => readFileSync(file, 'utf8').match(/'home-stock:[a-z0-9:-]+'/g) ?? [])].map(
        (quoted) => quoted.slice(1, -1),
      ),
    )
    const known = new Set<string>([...PERSON_KEYS, ...DEVICE_KEYS])
    expect([...used].filter((key) => !known.has(key))).toEqual([])
  })

  it('стирает ключи человека и не трогает настройки устройства', () => {
    const removed: string[] = []
    vi.stubGlobal('localStorage', { removeItem: (key: string) => removed.push(key) })
    forgetPersonOnDevice()
    vi.unstubAllGlobals()
    expect(removed).toEqual([...PERSON_KEYS])
    expect(removed.some((key) => DEVICE_KEYS.includes(key))).toBe(false)
  })
})
