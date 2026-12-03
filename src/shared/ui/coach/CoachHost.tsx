import { useEffect, useRef, useState } from 'react'
import {
  finishCoach,
  nextCoach,
  startCoach,
  useActiveCoach,
  useCoachCandidates,
  useCoachSeen,
  type CoachRequest,
} from '@/shared/lib/coach/coach'
import { useToastMessage } from '@/shared/lib/toast'
import { useActiveSheet } from '../sheet'
import { CoachWindow } from './CoachWindow'
import { findCoachTarget, isMoving } from './findCoachTarget'

/** Экран успокоился (закрылась шторка, ушёл тост) — окно ждёт ещё столько, чтобы не выскочить вдогонку. */
const SETTLE_MS = 600
const MAX_WAIT_MS = 60 * 60 * 1000

/**
 * Где элемент первого шага: на экране и стоит на месте (или окну он не нужен — оно по центру),
 * ещё едет (раздел над ним разворачивается) или его нет на экране.
 */
function targetState(request: CoachRequest): 'ready' | 'moving' | 'hidden' {
  const first = request.steps[0].target
  if (!first) return 'ready'
  const element = findCoachTarget(first)
  if (!element) return 'hidden'
  return isMoving(element) ? 'moving' : 'ready'
}

/**
 * Место для окон подсказок и советов. Монтируется один раз в каркасе приложения. Окно
 * открывается только на спокойном экране: без шторки, без тоста с «Вернуть» (окно закрыло
 * бы его кнопку), без экранной клавиатуры и не посреди перетаскивания. Поиск экран
 * исключает сам: пока он открыт, окон не предлагает.
 */
export function CoachHost() {
  const candidates = useCoachCandidates()
  const seen = useCoachSeen()
  const active = useActiveCoach()
  const sheet = useActiveSheet()
  const toast = useToastMessage()
  // Повод проверить очередь ещё раз, когда в прошлый раз помешала клавиатура или пауза.
  const [attempt, setAttempt] = useState(0)
  // Окна, чей спрятанный элемент уже открывали: второй раз не открываем, а ждём или уступаем.
  const revealed = useRef(new Set<string>())
  const calm = !sheet && !toast?.action

  useEffect(() => {
    if (active || !calm || candidates.length === 0) return
    const { candidate, retryAt } = nextCoach()
    if (!candidate && retryAt === null) return
    // Ждать советам бывает и сутки, и месяц, а таймер браузера дольше ~24 дней не держит:
    // проверяем хотя бы раз в час, очередь сама скажет, рано ли ещё.
    const delay = candidate ? SETTLE_MS : Math.min(MAX_WAIT_MS, Math.max(SETTLE_MS, retryAt! - Date.now()))
    const timer = window.setTimeout(() => {
      // Пока открыта клавиатура или строку несут пальцем, окно подождёт.
      const busy =
        document.documentElement.hasAttribute('data-keyboard') || document.querySelector("[data-dragging='true']") !== null
      // Окно, чьего элемента нет на экране (строку ещё не дорисовали, раздел свёрнут, а
      // открыть его окно не умеет), уступает следующему: одно такое не держит всю очередь.
      // Окно, чья строка ещё едет, очередь держит: через мгновение оно встанет на место.
      const canReveal = (request: CoachRequest) => request.reveal !== undefined && !revealed.current.has(request.id)
      const pick = busy
        ? null
        : nextCoach(Date.now(), (request) => targetState(request) !== 'hidden' || canReveal(request)).candidate
      const state = pick && targetState(pick.request)
      if (pick && state === 'ready') {
        revealed.current.delete(pick.request.id)
        startCoach(pick.request)
        return
      }
      if (pick && state === 'hidden') {
        // Элемент спрятан (продукт в свёрнутом разделе): открываем и показываем на следующей проверке.
        revealed.current.add(pick.request.id)
        pick.request.reveal?.()
      }
      setAttempt((count) => count + 1)
    }, delay)
    return () => window.clearTimeout(timer)
  }, [active, calm, candidates, seen, attempt])

  // Повод пропал, пока окно открыто (продукт удалили на другом телефоне): закрываем молча,
  // при новом поводе окно покажется снова.
  const withdrawn = active !== null && !candidates.some((candidate) => candidate.request.id === active.id)
  useEffect(() => {
    if (withdrawn) finishCoach(active.id, { seen: false })
  }, [withdrawn, active])

  return active && !withdrawn ? <CoachWindow key={active.id} request={active} /> : null
}
