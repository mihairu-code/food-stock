/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(import.meta.dirname, '../..')

interface VercelConfig {
  rewrites: { source: string; destination: string }[]
  headers: { source: string; headers: { key: string; value: string }[] }[]
}

const config = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8')) as VercelConfig

/** Адреса в vercel.json — регулярные выражения пути; здесь хватает их как есть. */
const matches = (source: string, path: string) => new RegExp(`^${source}$`).test(path)

describe('адреса на Vercel', () => {
  const app = config.rewrites.find((rule) => rule.destination === '/index.html')!

  it('экраны приложения открывает index.html', () => {
    for (const path of ['/', '/shopping', '/settings', '/invite/abc123']) {
      expect(matches(app.source, path), path).toBe(true)
    }
  })

  it('пропавший файл из /assets/ получает 404, а не index.html', () => {
    // Страница прошлой выкладки (старая вкладка, кеш сервис-воркера) просит файлы, которых
    // уже нет. Вместо них приходил index.html, и браузер ругался на стиль с типом text/html.
    expect(matches(app.source, '/assets/index-sPRD8n_A.css')).toBe(false)
    expect(matches(app.source, '/assets/index-CZv7baNh.js')).toBe(false)
  })

})
