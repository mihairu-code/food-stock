import { useEffect } from 'react'
import { backend, queryClient, qk, type DataChange, type HomeTable } from '@/shared/api'

/** Несколько событий подряд обрабатываются одним пакетом. */
const BATCH_MS = 150
/** События после своей правки могут быть её эхом: они не накладываются на кэш, а перечитывают таблицу. */
const ECHO_WINDOW_MS = 2000

/** ['hh', дом, часть]. */
const CACHE_PART: Record<HomeTable | 'household_invites', string> = {
  sections: 'sections',
  products: 'products',
  shopping_items: 'shopping-items',
  household_invites: 'invites',
}

interface Received {
  change: DataChange
  maybeEcho: boolean
}

type Row = { id: string }

const isPart = (part: string) => ({ queryKey }: { queryKey: readonly unknown[] }) =>
  queryKey[0] === 'hh' && queryKey[2] === part

/** Новая строка встаёт в конец, изменённая заменяет прежнюю. */
function putRow(table: HomeTable, row: Row & { household_id: string }): void {
  queryClient.setQueryData<Row[]>(['hh', row.household_id, CACHE_PART[table]], (list) => {
    if (!list) return list
    const index = list.findIndex((existing) => existing.id === row.id)
    if (index < 0) return [...list, row]
    const next = [...list]
    next[index] = row
    return next
  })
}

type DeletedTable = HomeTable | 'household_invites'

const cachedLists = (table: DeletedTable) =>
  queryClient.getQueryCache().findAll({ predicate: isPart(CACHE_PART[table]) })

/** Realtime не фильтрует удаления: строки нет в загруженных домах — удаление чужое. */
function isCachedRow(table: DeletedTable, id: string): boolean {
  return cachedLists(table).some((query) => (query.state.data as Row[] | undefined)?.some((row) => row.id === id))
}

function dropRow(table: DeletedTable, id: string): void {
  for (const query of cachedLists(table)) {
    queryClient.setQueryData<Row[]>(query.queryKey, (list) => list?.filter((row) => row.id !== id))
  }
}

/** Когда строку на месте поправить нельзя — ровно изменившуюся часть. */
function refetchTable(table: DeletedTable | 'households' | 'household_members'): void {
  switch (table) {
    case 'households':
      void queryClient.invalidateQueries({ queryKey: qk.memberships })
      return
    case 'household_members':
      // Меня самого могли удалить из дома.
      void queryClient.invalidateQueries({ queryKey: qk.memberships })
      void queryClient.invalidateQueries({ predicate: isPart('members') })
      return
    case 'household_invites':
      void queryClient.invalidateQueries({ predicate: isPart('invites') })
      return
    default:
      void queryClient.invalidateQueries({ predicate: isPart(CACHE_PART[table]) })
  }
}

function applyBatch(batch: Received[]): void {
  if (batch.some(({ change }) => change.kind === 'everything')) {
    void queryClient.invalidateQueries({ queryKey: ['hh'] })
    void queryClient.invalidateQueries({ queryKey: qk.memberships })
    return
  }
  const toRefetch = new Set<Parameters<typeof refetchTable>[0]>()
  for (const { change, maybeEcho } of batch) {
    if (change.kind === 'everything') continue
    if (change.kind === 'delete' && !isCachedRow(change.table, change.id)) continue
    if (change.kind === 'table' || maybeEcho) toRefetch.add(change.table)
    else if (change.kind === 'upsert') putRow(change.table, change.row)
    else dropRow(change.table, change.id)
  }
  toRefetch.forEach(refetchTable)
}

/**
 * Изменённая строка ложится прямо в кэш, без запроса за всем домом. Пока свои правки летят
 * на сервер, события копятся: иначе легли бы поверх оптимистичного состояния.
 */
export function useRealtimeSync(householdIds: readonly string[]): void {
  // Подписка пересоздаётся, только когда меняется набор домов, а не массив.
  const homes = [...householdIds].sort().join(',')

  useEffect(() => {
    if (!homes) return
    let timer: number | undefined
    let pending: Received[] = []
    let echoUntil = 0

    const stopWatchingMutations = queryClient.getMutationCache().subscribe(() => {
      echoUntil = Date.now() + ECHO_WINDOW_MS
    })

    const flushWhenIdle = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        if (queryClient.isMutating() > 0) return flushWhenIdle()
        const batch = pending
        pending = []
        applyBatch(batch)
      }, BATCH_MS)
    }

    const unsubscribe = backend.subscribe(homes.split(','), (change) => {
      pending.push({ change, maybeEcho: queryClient.isMutating() > 0 || Date.now() < echoUntil })
      flushWhenIdle()
    })
    return () => {
      window.clearTimeout(timer)
      stopWatchingMutations()
      unsubscribe()
    }
  }, [homes])
}
