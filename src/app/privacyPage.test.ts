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

  it('переход в приложение и обратно — без белого кадра: обе стороны включают @view-transition', () => {
    // Правило нужно и старому, и новому документу; в index.html оно встроено, чтобы работать
    // до загрузки стилей приложения.
    const app = readFileSync(join(ROOT, 'index.html'), 'utf8')
    const about = readFileSync(join(ROOT, 'public/about.html'), 'utf8')
    for (const html of [page, about, app]) expect(html).toMatch(/@view-transition\s*{\s*navigation:\s*auto;?\s*}/)
    for (const html of [page, about]) expect(html).toContain('<meta name="theme-color" content="#171815"')
  })

  it('стрелка назад ведёт в настройки приложения', () => {
    expect(page).toContain('<a class="back" href="/settings"')
  })

  it('адрес /privacy ведёт на неё раньше, чем всё остальное уходит в приложение', () => {
    const { rewrites } = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8')) as {
      rewrites: { source: string; destination: string }[]
    }
    expect(rewrites[0]).toEqual({ source: '/privacy', destination: '/privacy.html' })
    expect(rewrites.at(-1)).toEqual({ source: '/((?!assets/).*)', destination: '/index.html' })
  })
})
