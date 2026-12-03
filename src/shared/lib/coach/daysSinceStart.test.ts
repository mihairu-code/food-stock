import { describe, expect, it } from 'vitest'
import { DAY_MS } from '../time'
import { daysSinceStart } from './daysSinceStart'

describe('сколько дней человек с приложением', () => {
  it('считается от создания аккаунта до переданного времени, а не до запуска', () => {
    const created = '2026-12-01T00:00:00Z'
    const start = Date.parse(created)
    expect(daysSinceStart(created, start + 2 * DAY_MS)).toBe(2)
    // Вкладка открыта днями: те же часы через сутки дают уже третий день.
    expect(daysSinceStart(created, start + 3 * DAY_MS)).toBe(3)
  })
})
