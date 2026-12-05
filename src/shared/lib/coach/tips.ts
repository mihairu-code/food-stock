import { createStore, useStore } from '../store'
import { readStored, writeStored } from '../storage'

/** Советы выключены — 'off', включены — ключа нет. */
const ENABLED_KEY = 'home-stock:tips'
/** Поводы для советов. Аналитики нет, всё остаётся на устройстве. */
const EVENTS_KEY = 'home-stock:tip-events'
/** «Закончилось» и «Куплено» с такой разницей — значит, отметили прямо в магазине. */
export const QUICK_BUY_MS = 30 * 60 * 1000

export interface TipEvents {
  /** Удалили продукт младше недели (повод для совета); 0 — не было. */
  oneOffDeletedAt: number
  shoppingReordered: boolean
  /** id → время; ждёт «Куплено». */
  outAt: Record<string, number>
  quickBuys: number
  opens: number
}

const EMPTY: TipEvents = { oneOffDeletedAt: 0, shoppingReordered: false, outAt: {}, quickBuys: 0, opens: 0 }

const num = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : 0)

/** Недостающее и битое — по умолчанию. */
export function parseTipEvents(raw: string | null): TipEvents {
  if (!raw) return EMPTY
  try {
    const parsed = JSON.parse(raw) as Partial<Record<keyof TipEvents, unknown>> | null
    if (!parsed || typeof parsed !== 'object') return EMPTY
    const outAt =
      parsed.outAt && typeof parsed.outAt === 'object' && !Array.isArray(parsed.outAt)
        ? Object.fromEntries(Object.entries(parsed.outAt).filter(([, at]) => typeof at === 'number'))
        : {}
    return {
      oneOffDeletedAt: num(parsed.oneOffDeletedAt),
      shoppingReordered: parsed.shoppingReordered === true,
      outAt,
      quickBuys: num(parsed.quickBuys),
      opens: num(parsed.opens),
    }
  } catch {
    return EMPTY
  }
}

export function afterMarkedOut(events: TipEvents, id: string, now: number): TipEvents {
  const fresh = Object.fromEntries(Object.entries(events.outAt).filter(([, at]) => now - at <= QUICK_BUY_MS))
  return { ...events, outAt: { ...fresh, [id]: now } }
}

export function afterBought(events: TipEvents, id: string, now: number): TipEvents {
  const outAt = events.outAt[id]
  if (outAt === undefined) return events
  const rest = Object.fromEntries(Object.entries(events.outAt).filter(([key]) => key !== id))
  const quick = now - outAt <= QUICK_BUY_MS
  return { ...events, outAt: rest, quickBuys: events.quickBuys + (quick ? 1 : 0) }
}

const events = createStore<TipEvents>(parseTipEvents(readStored(EVENTS_KEY)))
const enabled = createStore<boolean>(readStored(ENABLED_KEY) !== 'off')

function update(next: TipEvents): void {
  events.set(next)
  writeStored(EVENTS_KEY, JSON.stringify(next))
}

export const noteAppOpen = () => update({ ...events.get(), opens: events.get().opens + 1 })
export const noteOneOffDeleted = () => update({ ...events.get(), oneOffDeletedAt: Date.now() })
export function noteShoppingReordered(): void {
  if (!events.get().shoppingReordered) update({ ...events.get(), shoppingReordered: true })
}
export const noteMarkedOut = (id: string) => update(afterMarkedOut(events.get(), id, Date.now()))
export function noteBought(id: string): void {
  const next = afterBought(events.get(), id, Date.now())
  if (next !== events.get()) update(next)
}

export function setTipsEnabled(on: boolean): void {
  enabled.set(on)
  writeStored(ENABLED_KEY, on ? null : 'off')
}

export const useTipEvents = () => useStore(events)
export const useTipsEnabled = () => useStore(enabled)
