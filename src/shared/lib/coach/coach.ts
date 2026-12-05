import { createStore, useStore } from '../store'
import { DAY_MS, HOUR_MS } from '../time'
import { readStored, writeStored } from '../storage'

const SEEN_KEY = 'home-stock:coach-seen'
/** id → время в мс, до которого совет отложен. */
const SNOOZED_KEY = 'home-stock:coach-snoozed'
const LAST_TIP_KEY = 'home-stock:tip-last'
const LAST_FEATURE_KEY = 'home-stock:feature-last'
/** Пауза после прошлого окна для накопившегося повода; окно на свежее действие не ждёт. */
export const BACKLOG_GAP_MS = 60_000
/** Советы — про привычки, не срочные. */
export const TIP_GAP_MS = DAY_MS
/** После обучения их набирается несколько, и подряд это слишком много. */
export const FEATURE_GAP_MS = 4 * HOUR_MS

/** Касание в вырезе: нажать сам элемент, листать шаги или ничего. Закрывает окно только его кнопка. */
export type CoachTap = 'press' | 'next' | 'none'

export interface CoachAction {
  label: string
  primary?: boolean
  run?: () => void
}

export interface CoachStep {
  /** data-coach элемента под вырезом; без него окно по центру. */
  target?: string
  title?: string
  text: string
  /** Ставится элементу в data-coach-motion, пока окно открыто. */
  motion?: string
  tap?: CoachTap
}

export interface CoachRequest {
  id: string
  /** При нескольких поводах сразу первым идёт меньший номер. */
  order: number
  steps: CoachStep[]
  tap: CoachTap
  /**
   * tip — совет по привычке, не чаще раза в сутки; feature — совет по функции, не чаще раза
   * в 4 часа; offer — предложение, сразу и без паузы; tour — шаг обучения: не запоминается
   * показанным, а по закрытию зовёт onDone.
   */
  kind?: 'tip' | 'feature' | 'offer' | 'tour'
  /** Человек закрыл окно сам. */
  onDone?: () => void
  /** Закрытый совет вернётся через столько дней («Не напоминать» — насовсем). */
  repeatDays?: number
  progress?: string
  actions?: CoachAction[]
  /** Открывает спрятанный элемент первого шага (продукт в свёрнутом разделе). */
  reveal?: () => void
}

export interface CoachCandidate {
  request: CoachRequest
  since: number
}

export interface CoachMemory {
  seen: ReadonlySet<string>
  snoozed: Readonly<Record<string, number>>
  lastClosedAt: number
  lastTipAt: number
  lastFeatureAt: number
}

/** Битая или чужая запись не должна ронять приложение. */
export function parseSeen(raw: string | null): string[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

export function parseSnoozed(raw: string | null): Record<string, number> {
  if (!raw) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    return Object.fromEntries(Object.entries(parsed).filter(([, until]) => typeof until === 'number'))
  } catch {
    return {}
  }
}

export interface CoachPick {
  candidate: CoachCandidate | null
  /** Когда спросить снова, если кто-то ждёт паузы. */
  retryAt: number | null
}

export type CoachShowable = (request: CoachRequest) => boolean

/**
 * Свежий повод — сразу, накопившийся — через BACKLOG_GAP_MS; советы — с паузами TIP_GAP_MS
 * и FEATURE_GAP_MS. Из готовых — с меньшим номером; окно, которое сейчас не показать, уступает.
 */
export function pickCoach(
  candidates: readonly CoachCandidate[],
  memory: CoachMemory,
  now: number,
  showable: CoachShowable = () => true,
): CoachPick {
  const tipsFrom = memory.lastTipAt > 0 ? memory.lastTipAt + TIP_GAP_MS : 0
  const featuresFrom = memory.lastFeatureAt > 0 ? memory.lastFeatureAt + FEATURE_GAP_MS : 0
  const backlogFrom = memory.lastClosedAt + BACKLOG_GAP_MS
  let retryAt = Infinity
  const ready: CoachCandidate[] = []
  for (const candidate of candidates) {
    const { id, kind } = candidate.request
    if (memory.seen.has(id)) continue
    const from = Math.max(
      memory.snoozed[id] ?? 0,
      kind === 'tip' ? tipsFrom : 0,
      kind === 'feature' ? featuresFrom : 0,
      candidate.since > memory.lastClosedAt && kind !== 'feature' ? 0 : backlogFrom,
    )
    if (from > now) retryAt = Math.min(retryAt, from)
    else if (showable(candidate.request)) ready.push(candidate)
  }
  ready.sort((a, b) => a.request.order - b.request.order)
  if (ready.length > 0) return { candidate: ready[0], retryAt: null }
  return { candidate: null, retryAt: Number.isFinite(retryAt) ? retryAt : null }
}

const candidates = createStore<readonly CoachCandidate[]>([])
const seen = createStore<ReadonlySet<string>>(new Set(parseSeen(readStored(SEEN_KEY))))
const active = createStore<CoachRequest | null>(null)
let snoozed = parseSnoozed(readStored(SNOOZED_KEY))
let lastTipAt = Number(readStored(LAST_TIP_KEY)) || 0
let lastFeatureAt = Number(readStored(LAST_FEATURE_KEY)) || 0
let lastClosedAt = 0

/** Повторный вызов обновляет тексты, но не время повода. */
export function offerCoach(request: CoachRequest): void {
  const list = candidates.get()
  const existing = list.find((candidate) => candidate.request.id === request.id)
  if (existing?.request === request) return
  const since = existing?.since ?? Date.now()
  candidates.set([...list.filter((candidate) => candidate !== existing), { request, since }])
}

/** Открытое окно закроется само. */
export function withdrawCoach(id: string): void {
  const list = candidates.get()
  if (list.some((candidate) => candidate.request.id === id)) {
    candidates.set(list.filter((candidate) => candidate.request.id !== id))
  }
}

export function nextCoach(now = Date.now(), showable?: CoachShowable): CoachPick {
  return pickCoach(candidates.get(), { seen: seen.get(), snoozed, lastClosedAt, lastTipAt, lastFeatureAt }, now, showable)
}

export function startCoach(request: CoachRequest): void {
  active.set(request)
}

/** `seen: false` — окно пропало без участия человека, и при новом поводе покажется снова. */
export function finishCoach(id: string, { seen: wasSeen }: { seen: boolean }): void {
  const request = active.get()
  if (request?.id !== id) return
  const now = Date.now()
  // Шаг обучения ведёт своё состояние (tour.ts): обучение можно пройти заново целиком.
  if (wasSeen && request.kind !== 'tour') {
    if (request.repeatDays) {
      snoozed = { ...snoozed, [id]: now + request.repeatDays * DAY_MS }
      writeStored(SNOOZED_KEY, JSON.stringify(snoozed))
    } else {
      markCoachSeen(id)
    }
  }
  if (wasSeen && request.kind === 'tip') {
    lastTipAt = now
    writeStored(LAST_TIP_KEY, String(now))
  }
  if (wasSeen && request.kind === 'feature') {
    lastFeatureAt = now
    writeStored(LAST_FEATURE_KEY, String(now))
  }
  lastClosedAt = now
  active.set(null)
  if (wasSeen) request.onDone?.()
}

/** Для того, что показывается без окна (длинный тост), и для совета после «Не напоминать». */
export function markCoachSeen(id: string): void {
  if (seen.get().has(id)) return
  const next = new Set(seen.get()).add(id)
  seen.set(next)
  writeStored(SEEN_KEY, JSON.stringify([...next]))
}

export const isCoachSeen = (id: string): boolean => seen.get().has(id)

export const useCoachCandidates = () => useStore(candidates)
export const useCoachSeen = () => useStore(seen)
export const useActiveCoach = () => useStore(active)
