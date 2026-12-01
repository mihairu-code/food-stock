import { useEffect, useRef } from 'react'
import { offerCoach, withdrawCoach, type CoachRequest } from './coach'

/**
 * Экран сообщает, для каких окон сейчас есть повод: окна из списка предлагаются, пропавшие
 * из него — снимаются. Когда показать, решает CoachHost. Окно с теми же id и содержимым
 * повторно не предлагается, поэтому новый список на каждой отрисовке очередь не будит.
 */
export function useCoachOffers(requests: readonly CoachRequest[]): void {
  // Что уже предложено: id → содержимое окна (без функций) на момент предложения.
  const offered = useRef(new Map<string, string>())

  useEffect(() => {
    const next = new Map(requests.map((request) => [request.id, JSON.stringify(request)]))
    for (const id of offered.current.keys()) if (!next.has(id)) withdrawCoach(id)
    for (const request of requests) if (offered.current.get(request.id) !== next.get(request.id)) offerCoach(request)
    offered.current = next
  })

  useEffect(
    () => () => {
      for (const id of offered.current.keys()) withdrawCoach(id)
      offered.current = new Map()
    },
    [],
  )
}
