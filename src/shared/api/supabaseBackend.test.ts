import { beforeEach, describe, expect, it, vi } from 'vitest'

/*
 * Что Supabase-хранилище отправляет в базу. Сам Supabase здесь подменён: запись в таблицу
 * запоминается и возвращается как строка. Правила базы проверяет supabase/tests.
 */

const inserted: { table: string; row: Record<string, unknown> }[] = []
const called: { fn: string; args: Record<string, unknown> }[] = []
/** Ошибка, которую вернёт следующий вызов функции базы. */
let rpcError: { code: string; message: string; hint?: string } | null = null

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: (table: string) => ({
      insert: (row: Record<string, unknown>) => {
        inserted.push({ table, row })
        return { select: () => ({ single: async () => ({ data: row, error: null }) }) }
      },
    }),
    rpc: async (fn: string, args: Record<string, unknown>) => {
      called.push({ fn, args })
      const error = rpcError
      rpcError = null
      return { data: null, error }
    },
  }),
}))

const { createSupabaseBackend } = await import('./supabaseBackend')
const { limitMessage } = await import('./backendError')

beforeEach(() => {
  inserted.length = 0
  called.length = 0
})

it('новый продукт уходит с kind = staple: прежние версии ведут его как постоянный', async () => {
  const backend = createSupabaseBackend('https://example.test', 'public-key')
  await backend.createProduct('h1', { id: 'p1', section_id: 's1', name: 'Молоко', icon: null })
  expect(inserted).toEqual([
    { table: 'products', row: { household_id: 'h1', kind: 'staple', id: 'p1', section_id: 's1', name: 'Молоко', icon: null } },
  ])
})

it('у раздела нет kind', async () => {
  const backend = createSupabaseBackend('https://example.test', 'public-key')
  await backend.createSection('h1', { id: 's1', name: 'Шкаф', icon: null, sort_order: 0 })
  expect(inserted).toEqual([
    { table: 'sections', row: { household_id: 'h1', id: 's1', name: 'Шкаф', icon: null, sort_order: 0 } },
  ])
})

it('«Покинуть дом» вызывает leave_household только с домом: кто уходит, база знает по входу', async () => {
  const backend = createSupabaseBackend('https://example.test', 'public-key')
  await backend.leaveHousehold('h1')
  expect(called).toEqual([{ fn: 'leave_household', args: { p_household_id: 'h1' } }])
})

describe('отзыв', () => {
  const feedback = { kind: 'bug', message: 'Не сохраняется', contact: null, context: { version: '1.5.0' } } as const

  it('уходит в send_feedback со снимком как есть', async () => {
    const backend = createSupabaseBackend('https://example.test', 'public-key')
    expect(await backend.sendFeedback(feedback)).toBe('sent')
    expect(called).toEqual([
      {
        fn: 'send_feedback',
        args: { p_kind: 'bug', p_message: 'Не сохраняется', p_contact: null, p_context: { version: '1.5.0' } },
      },
    ])
  })

  it('лимит на сутки — отдельный ответ, а не ошибка; другие ошибки пробрасываются', async () => {
    const backend = createSupabaseBackend('https://example.test', 'public-key')
    rpcError = { code: 'FB429', message: 'Не больше пяти отзывов в сутки' }
    expect(await backend.sendFeedback(feedback)).toBe('too-many')
    rpcError = { code: '23514', message: 'check violation' }
    await expect(backend.sendFeedback(feedback)).rejects.toThrow('check violation')
  })
})

describe('предел дома (миграция 0017)', () => {
  it('код и подсказка базы доходят до приложения, и тост называет предел', async () => {
    const backend = createSupabaseBackend('https://example.test', 'public-key')
    rpcError = { code: 'LM429', message: 'Предел дома', hint: 'household_invites:20' }
    const error = await backend.createInvite('h1').catch((caught: unknown) => caught)
    expect(error).toMatchObject({ code: 'LM429', hint: 'household_invites:20' })
    expect(limitMessage(error)).toEqual({ key: 'limit.household_invites', params: { count: 20 } })
  })

  it('другие ошибки — не предел: остаётся обычный тост', async () => {
    const backend = createSupabaseBackend('https://example.test', 'public-key')
    rpcError = { code: '42501', message: 'Приглашать может только владелец дома' }
    expect(limitMessage(await backend.createInvite('h1').catch((caught: unknown) => caught))).toBeNull()
    expect(limitMessage(new Error('сеть'))).toBeNull()
  })
})
