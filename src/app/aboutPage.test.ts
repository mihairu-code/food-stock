/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LANGS } from '@/shared/i18n'

const ROOT = join(import.meta.dirname, '../..')
const page = readFileSync(join(ROOT, 'public/about.html'), 'utf8')

describe('страница о приложении (главная для экрана согласия Google)', () => {
  it('есть на каждом языке приложения', () => {
    for (const lang of LANGS) expect(page).toContain(`<section id="${lang}" lang="${lang}">`)
  })

  it('без скриптов: Google читает её без входа и без JavaScript', () => {
    expect(page).not.toMatch(/<script/i)
  })

  it('называет приложение так же, как экран согласия, — Stockki', () => {
    expect(page.match(/<h1>Stockki<\/h1>/g)).toHaveLength(LANGS.length)
  })

  it('ведёт в приложение и на страницу о данных', () => {
    expect(page).toContain('<a class="open" href="/">')
    for (const lang of LANGS) expect(page).toContain(`href="/privacy#${lang}"`)
  })

  it('адрес /about ведёт на неё раньше, чем всё остальное уходит в приложение', () => {
    const { rewrites } = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8')) as {
      rewrites: { source: string; destination: string }[]
    }
    const about = rewrites.findIndex((rule) => rule.source === '/about')
    expect(rewrites[about]).toEqual({ source: '/about', destination: '/about.html' })
    expect(about).toBeLessThan(rewrites.length - 1)
  })
})
