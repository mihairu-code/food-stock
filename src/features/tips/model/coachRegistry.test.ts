import { describe, expect, it, vi } from 'vitest'
import type { Product, Section } from '@/shared/api'
import type { Translate } from '@/shared/i18n'
import { TOUR_DONE, TOUR_STEPS } from '@/shared/lib/coach/tour'
import {
  dueCoachRequests,
  HOME_WINDOWS,
  SHOPPING_WINDOWS,
  type HomeCoachContext,
  type ShoppingCoachContext,
} from './coachRegistry'

// Реестр зовёт шторки и настройки вида; в тестах без браузера они не нужны.
vi.mock('@/shared/lib/appearance', () => ({ setMinimal: vi.fn() }))
vi.mock('@/shared/ui', () => ({ openSheet: vi.fn() }))

const t: Translate = (key, params) => (params ? `${key} ${JSON.stringify(params)}` : key)
const NOW = Date.parse('2026-12-01T12:00:00Z')

const section = (id: string): Section => ({
  id,
  household_id: 'h',
  name: id,
  icon: null,
  sort_order: 0,
  created_at: '2026-11-01T00:00:00Z',
})

const product = (id: string, patch: Partial<Product> = {}): Product => ({
  id,
  household_id: 'h',
  section_id: 's1',
  name: id,
  icon: null,
  kind: 'staple',
  is_available: true,
  to_buy: false,
  created_by: null,
  created_at: '2026-11-01T00:00:00Z',
  updated_at: '2026-11-01T00:00:00Z',
  ...patch,
})

const home = (patch: Partial<HomeCoachContext> = {}): HomeCoachContext => ({
  t,
  active: true,
  step: TOUR_DONE,
  tipsEnabled: true,
  days: 0,
  events: { oneOffDeletedAt: 0, shoppingReordered: false, outAt: {}, quickBuys: 0, opens: 0 },
  now: NOW,
  sections: [section('s1')],
  products: [product('milk')],
  row: product('milk'),
  plus: product('milk'),
  stale: undefined,
  crowded: undefined,
  searchShown: false,
  colorSafe: false,
  hoverActions: false,
  minimal: false,
  anonymous: false,
  googleAvailable: true,
  appleBrowser: false,
  installMethod: undefined,
  homes: 1,
  supabase: true,
  canInvite: false,
  expandSection: vi.fn(),
  signIn: vi.fn(),
  deleteProduct: vi.fn(),
  invite: vi.fn(),
  ...patch,
})

const shopping = (patch: Partial<ShoppingCoachContext> = {}): ShoppingCoachContext => ({
  t,
  active: true,
  step: TOUR_DONE,
  tipsEnabled: true,
  now: NOW,
  days: 0,
  events: { oneOffDeletedAt: 0, shoppingReordered: false, outAt: {}, quickBuys: 0, opens: 0 },
  entries: 0,
  ...patch,
})

const homeIds = (patch: Partial<HomeCoachContext> = {}) => dueCoachRequests(HOME_WINDOWS, home(patch)).map(({ id }) => id)
const shoppingIds = (patch: Partial<ShoppingCoachContext> = {}) =>
  dueCoachRequests(SHOPPING_WINDOWS, shopping(patch)).map(({ id }) => id)

describe('реестр окон', () => {
  it('номера и виды окон — как в ТЗ обучения', () => {
    const table = [...HOME_WINDOWS, ...SHOPPING_WINDOWS]
      .map(({ id, order, kind }) => [typeof id === 'string' ? id : 'tip-stale-…', order, kind ?? null])
      .sort((a, b) => (a[1] as number) - (b[1] as number))
    expect(table).toEqual([
      ['tour-1', 1, 'tour'],
      ['tour-2', 2, 'tour'],
      ['tour-3', 3, 'tour'],
      ['tour-4', 4, 'tour'],
      ['tour-5', 5, 'tour'],
      ['invite', 10, 'offer'],
      ['feature-drag-products', 11, 'feature'],
      ['feature-drag-sections', 12, 'feature'],
      ['feature-search', 13, 'feature'],
      ['tip-homes', 14, 'offer'],
      ['tip-one-off', 101, 'tip'],
      ['tip-stale-…', 102, 'tip'],
      ['tip-account', 103, 'tip'],
      ['tip-install', 104, 'tip'],
      ['tip-shop-order', 105, 'tip'],
      ['tip-crowded', 106, 'tip'],
      ['tip-minimal', 107, 'tip'],
      ['tip-mark-early', 108, 'tip'],
      ['tip-homes', 109, 'tip'],
    ])
  })

  it('номер шага обучения совпадает с его очередью', () => {
    const tour = [...HOME_WINDOWS, ...SHOPPING_WINDOWS].filter(({ kind }) => kind === 'tour')
    expect(tour.map(({ order }) => order).sort()).toEqual(Array.from({ length: TOUR_STEPS }, (_, i) => i + 1))
  })

  it('экран не готов (загрузка, другая вкладка, открыт поиск) — окон нет', () => {
    expect(homeIds({ active: false, step: 1, products: [] })).toEqual([])
    expect(shoppingIds({ active: false, step: 3, entries: 5 })).toEqual([])
  })
})

describe('обучение', () => {
  it('шаг 1 — только в пустом доме с разделами', () => {
    expect(homeIds({ step: 1, products: [] })).toEqual(['tour-1'])
    expect(homeIds({ step: 1, products: [], sections: [] })).toEqual([])
    expect(homeIds({ step: 1 })).toEqual([])
  })

  it('шаг 2 встаёт на продукт не в покупках, шаг 4 — на первый видимый', () => {
    expect(homeIds({ step: 2 })).toEqual(['tour-2'])
    expect(homeIds({ step: 2, plus: undefined })).toEqual([])
    expect(homeIds({ step: 4 })).toEqual(['tour-4'])
    expect(homeIds({ step: 4, row: undefined })).toEqual([])
    const [tour2] = dueCoachRequests(HOME_WINDOWS, home({ step: 2, plus: product('bread') }))
    expect(tour2.steps.map(({ target }) => target)).toEqual(['item-bread-main', 'item-bread-toggle', 'tab-shopping'])
  })

  it('шаг 4: пальцем — свайп, мышью — карандаш и крестик на строке', () => {
    const [touch] = dueCoachRequests(HOME_WINDOWS, home({ step: 4 }))
    expect([touch.steps[0].text, touch.steps[0].motion]).toEqual(['coach.swipe', 'jiggle'])
    const [mouse] = dueCoachRequests(HOME_WINDOWS, home({ step: 4, hoverActions: true }))
    expect([mouse.steps[0].text, mouse.steps[0].motion]).toEqual(['coach.hoverActions', 'actions'])
  })

  it('шаг 3 — в покупках: со строками галочка и «Добавить», в пустых — только «Добавить»', () => {
    const steps = (entries: number) =>
      dueCoachRequests(SHOPPING_WINDOWS, shopping({ step: 3, entries }))[0].steps.map(({ target, text }) => [target, text])
    expect(steps(1)).toEqual([
      ['shopping-toggle', 'coach.buy'],
      ['shopping-add', 'coach.shoppingAdd'],
    ])
    // В пустых «Покупках» обучение не останавливается: про галочку — словами.
    expect(steps(0)).toEqual([['shopping-add', 'coach.buyLater']])
  })

  it('шаг 5 — на первом разделе', () => {
    const [tour5] = dueCoachRequests(HOME_WINDOWS, home({ step: 5 }))
    expect(tour5.id).toBe('tour-5')
    expect(tour5.steps[1].target).toBe('section-edit-s1')
  })

  it('во время обучения советов нет', () => {
    const many = Array.from({ length: 40 }, (_, i) => product(`p${i}`))
    expect(homeIds({ step: 4, days: 30, products: many, searchShown: true, canInvite: true })).toEqual(['tour-4'])
  })
})

describe('советы', () => {
  const many = Array.from({ length: 40 }, (_, i) => product(`p${i}`))

  it('советы по функциям — с первого дня, по привычкам — с третьего', () => {
    const busy = { products: many, searchShown: true, canInvite: true, sections: ['a', 'b', 'c'].map(section) }
    expect(homeIds({ ...busy, days: 2 })).toEqual([
      'invite',
      'feature-drag-products',
      'feature-drag-sections',
      'feature-search',
    ])
    expect(homeIds({ ...busy, days: 3 })).toContain('tip-minimal')
  })

  it('выключенные советы — ни одного окна, кроме обучения', () => {
    expect(homeIds({ tipsEnabled: false, days: 30, products: many, canInvite: true })).toEqual([])
    expect(homeIds({ tipsEnabled: false, step: 2 })).toEqual(['tour-2'])
  })

  it('пороги советов по функциям', () => {
    expect(homeIds({ products: many.slice(0, 6) })).toEqual([])
    expect(homeIds({ products: many.slice(0, 7) })).toEqual(['feature-drag-products'])
    expect(homeIds({ products: many.slice(0, 7), row: undefined })).toEqual([])
    expect(homeIds({ sections: ['a', 'b'].map(section) })).toEqual([])
  })

  it('у давно закончившегося продукта свой id', () => {
    const stale = product('ketchup', { is_available: false })
    const due = dueCoachRequests(HOME_WINDOWS, home({ days: 3, stale }))
    expect(due.map(({ id }) => id)).toEqual(['tip-stale-ketchup'])
    expect(due[0].steps[0].target).toBe('item-ketchup-row')
  })

  it('окно на продукте разворачивает его раздел', () => {
    const expandSection = vi.fn()
    const bread = product('bread', { section_id: 'cupboard' })
    for (const ctx of [
      home({ step: 2, plus: bread, expandSection }),
      home({ step: 4, row: bread, expandSection }),
      home({ row: bread, products: many.slice(0, 7), expandSection }),
      home({ days: 3, stale: { ...bread, is_available: false }, expandSection }),
    ]) {
      const [request] = dueCoachRequests(HOME_WINDOWS, ctx)
      request.reveal?.()
    }
    expect(expandSection.mock.calls).toEqual([['cupboard'], ['cupboard'], ['cupboard'], ['cupboard']])
  })

  it('«Не потерять дом» повторяется через 30 дней, на iPhone — свой текст', () => {
    const [tip] = dueCoachRequests(
      HOME_WINDOWS,
      home({ days: 3, anonymous: true, appleBrowser: true, installMethod: 'ios', events: { ...home().events, opens: 3 } }),
    )
    expect(tip.id).toBe('tip-account')
    expect(tip.repeatDays).toBe(30)
    expect(tip.steps[0].text).toBe('tip.accountSafari')
  })

  it('«Установите приложение» — в браузере, который умеет ставить, и не на iPhone без аккаунта', () => {
    expect(homeIds({ days: 3, installMethod: 'android' })).toEqual(['tip-install'])
    expect(homeIds({ days: 2, installMethod: 'android' })).toEqual([])
    // Уже установлено или браузер не умеет — звать некуда.
    expect(homeIds({ days: 3, installMethod: undefined })).toEqual([])
    expect(homeIds({ days: 3, installMethod: 'none' })).toEqual([])
    // На iPhone без аккаунта установленное приложение не увидит дом из Safari.
    expect(homeIds({ days: 3, installMethod: 'ios', appleBrowser: true, anonymous: true, googleAvailable: false })).toEqual([])
    expect(homeIds({ days: 3, installMethod: 'ios', appleBrowser: true })).toEqual(['tip-install'])
  })

  it('меню домов — только с сервером', () => {
    expect(homeIds({ days: 3, homes: 2 })).toEqual(['tip-homes'])
    expect(homeIds({ days: 3, homes: 2, supabase: false })).toEqual([])
  })

  it('меню домов при втором доме — сразу после обучения, без третьего дня', () => {
    const [tip] = dueCoachRequests(HOME_WINDOWS, home({ days: 0, homes: 2 }))
    expect([tip.id, tip.kind]).toEqual(['tip-homes', 'offer'])
    // Второй дом в обжитом доме — всё равно один совет, а не два.
    const many = Array.from({ length: 15 }, (_, i) => product(`p${i}`))
    expect(homeIds({ days: 20, homes: 2, products: many }).filter((id) => id === 'tip-homes')).toEqual(['tip-homes'])
  })

  it('меню домов с одним домом — совет по привычке, когда дом обжит', () => {
    const many = Array.from({ length: 15 }, (_, i) => product(`p${i}`))
    expect(homeIds({ days: 13, products: many })).not.toContain('tip-homes')
    const [tip] = dueCoachRequests(HOME_WINDOWS, home({ days: 14, products: many })).filter(({ id }) => id === 'tip-homes')
    expect(tip.kind).toBe('tip')
  })

  it('порядок магазина — с восьми строк, если ещё не переставляли', () => {
    expect(shoppingIds({ days: 3, entries: 7 })).toEqual([])
    expect(shoppingIds({ days: 3, entries: 8 })).toEqual(['tip-shop-order'])
    expect(shoppingIds({ days: 2, entries: 8 })).toEqual([])
    expect(shoppingIds({ days: 3, entries: 8, events: { ...shopping().events, shoppingReordered: true } })).toEqual([])
  })

  it('кнопки советов зовут то, что передал экран', () => {
    const ctx = home({ canInvite: true })
    const [invite] = dueCoachRequests(HOME_WINDOWS, ctx)
    invite.actions?.[1].run?.()
    expect(ctx.invite).toHaveBeenCalledOnce()
  })
})
