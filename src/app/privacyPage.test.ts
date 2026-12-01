/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LANGS } from '@/shared/i18n'

const ROOT = join(import.meta.dirname, '../..')
const page = readFileSync(join(ROOT, 'public/privacy.html'), 'utf8')

describe('страница «Данные и приватность»', () => {
  it('есть на каждом языке приложения', () => {
    for (const lang of LANGS) expect(page).toContain(`<section id="${lang}" lang="${lang}">`)
  })

  it('без скриптов: открывается без входа и под строгой CSP', () => {
    expect(page).not.toMatch(/<script/i)
  })

  it('стрелка назад ведёт в настройки приложения', () => {
    expect(page).toContain('<a class="back" href="/settings"')
  })

  it('адрес /privacy ведёт на неё раньше, чем всё остальное уходит в приложение', () => {
    const { rewrites } = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8')) as {
      rewrites: { source: string; destination: string }[]
    }
    expect(rewrites[0]).toEqual({ source: '/privacy', destination: '/privacy.html' })
    expect(rewrites.at(-1)).toEqual({ source: '/(.*)', destination: '/index.html' })
  })
})
