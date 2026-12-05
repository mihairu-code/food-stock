import { useEffect, useRef } from 'react'
import { offerCoach, withdrawCoach, type CoachRequest } from './coach'

/**
 * Окна из списка предлагаются, пропавшие — снимаются; когда показать, решает CoachHost.
 * То же содержимое повторно не предлагается: новый список на каждой отрисовке очередь не будит.
 */
export function useCoachOffers(requests: readonly CoachRequest[]): void {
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
