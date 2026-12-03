import { beforeEach, describe, expect, it, vi } from 'vitest'

/*
 * Что Supabase-хранилище отправляет в базу. Сам Supabase здесь подменён: запись в таблицу
 * запоминается и возвращается как строка. Правила базы проверяет supabase/tests.
 */

const inserted: { table: string; row: Record<string, unknown> }[] = []
const called: { fn: string; args: Record<string, unknown> }[] = []
interface Listener {
  options: { event: string; table: string; filter?: string }
  handle: (payload: { eventType: string; new: Record<string, unknown>; old: Record<string, unknown> }) => void
}
/** Подписки Realtime: на что подписались и куда придёт событие. */
const listeners: Listener[] = []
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
    channel: () => {
      const channel = {
        on: (_type: string, options: Listener['options'], handle: Listener['handle']) => {
          listeners.push({ options, handle })
          return channel
        },
        subscribe: () => channel,
      }
      return channel
    },
    removeChannel: async () => {},
    auth: {
      signOut: async (options: unknown) => {
        called.push({ fn: 'auth.signOut', args: { options } })
        // Пользователь уже удалён — сервер отвечает на выход ошибкой.
        throw new Error('user not found')
      },
    },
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
  listeners.length = 0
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

it('владелец уходит с наследником, а удаление дома — delete_household', async () => {
  const backend = createSupabaseBackend('https://example.test', 'public-key')
  await backend.leaveHousehold('h1', 'u2')
  await backend.deleteHousehold('h1')
  expect(called).toEqual([
    { fn: 'leave_household', args: { p_household_id: 'h1', p_heir: 'u2' } },
    { fn: 'delete_household', args: { p_household_id: 'h1' } },
  ])
})

it('удаление аккаунта: delete_my_account, затем выход на этом устройстве, даже если сервер ответит ошибкой', async () => {
  const backend = createSupabaseBackend('https://example.test', 'public-key')
  await backend.deleteMyAccount()
  expect(called).toEqual([
    { fn: 'delete_my_account', args: undefined },
    { fn: 'auth.signOut', args: { options: { scope: 'local' } } },
  ])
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

  it('шестой дом по ссылке — предел пяти домов (0023)', async () => {
    const backend = createSupabaseBackend('https://example.test', 'public-key')
    rpcError = { code: 'LM429', message: 'Предел: не больше 5 домов', hint: 'memberships:5' }
    const error = await backend.joinHousehold('a'.repeat(32), '').catch((caught: unknown) => caught)
    expect(limitMessage(error)).toEqual({ key: 'limit.memberships', params: { count: 5 } })
  })

  it('другие ошибки — не предел: остаётся обычный тост', async () => {
    const backend = createSupabaseBackend('https://example.test', 'public-key')
    rpcError = { code: '42501', message: 'Приглашать может только владелец дома' }
    expect(limitMessage(await backend.createInvite('h1').catch((caught: unknown) => caught))).toBeNull()
    expect(limitMessage(new Error('сеть'))).toBeNull()
  })
})

describe('Realtime: только свои дома', () => {
  const subscribe = () => {
    const changes: unknown[] = []
    createSupabaseBackend('https://example.test', 'public-key').subscribe(['h1', 'h2'], (change) => changes.push(change))
    /** Событие таблицы, как его прислал бы Realtime. */
    const send = (table: string, eventType: string, row: Record<string, unknown>) => {
      for (const { options, handle } of listeners) {
        if (options.table === table && options.event === eventType) {
          handle({ eventType, new: eventType === 'DELETE' ? {} : row, old: eventType === 'DELETE' ? row : {} })
        }
      }
    }
    return { changes, send }
  }

  it('вставки и правки слушаются с фильтром по своим домам, удаления — без фильтра (Realtime их не фильтрует)', () => {
    subscribe()
    const filters = listeners.map(({ options }) => `${options.table} ${options.event} ${options.filter ?? '—'}`)
    expect(filters).toContain('products INSERT household_id=in.(h1,h2)')
    expect(filters).toContain('products UPDATE household_id=in.(h1,h2)')
    expect(filters).toContain('products DELETE —')
    expect(filters).toContain('household_members UPDATE household_id=in.(h1,h2)')
    expect(filters).toContain('households UPDATE id=in.(h1,h2)')
    expect(listeners.every(({ options }) => options.event === 'DELETE' || options.filter)).toBe(true)
  })

  it('удаление участника или дома в чужом доме не вызывает перечитывания, в своём — вызывает', () => {
    const { changes, send } = subscribe()
    send('household_members', 'DELETE', { household_id: 'чужой', user_id: 'u9' })
    send('households', 'DELETE', { id: 'чужой' })
    expect(changes).toEqual([])
    send('household_members', 'DELETE', { household_id: 'h2', user_id: 'u1' })
    send('households', 'DELETE', { id: 'h1' })
    expect(changes).toEqual([
      { kind: 'table', table: 'household_members' },
      { kind: 'table', table: 'households' },
    ])
  })

  it('удалённая ссылка и строка дома приходят как удаление по идентификатору', () => {
    const { changes, send } = subscribe()
    send('household_invites', 'DELETE', { id: 'i1' })
    send('products', 'DELETE', { id: 'p1' })
    expect(changes).toEqual([
      { kind: 'delete', table: 'household_invites', id: 'i1' },
      { kind: 'delete', table: 'products', id: 'p1' },
    ])
  })
})
