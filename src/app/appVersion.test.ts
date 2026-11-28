/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { APP_VERSION } from '@/shared/lib/appVersion'

const ROOT = join(import.meta.dirname, '../..')

it('версия в package.json — та, что первой стоит в CHANGELOG.md, и она же в приложении', () => {
  // Новая версия в CHANGELOG.md — подними и package.json: `npm version 1.x.y --no-git-tag-version`.
  // По этому номеру разбирают отзывы.
  const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { version: string }
  const latest = readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf8').match(/^## (\d+\.\d+\.\d+)/m)?.[1]
  expect(version).toBe(latest)
  expect(APP_VERSION).toBe(version)
})
