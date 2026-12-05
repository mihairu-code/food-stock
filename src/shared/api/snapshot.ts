import { queryClient } from './queryClient'
import { readStoredJson, writeStored } from '@/shared/lib/storage'

/**
 * Снимок данных дома: при запуске он сразу на экране, а данные перечитываются в фоне.
 * Принадлежит одному пользователю и стирается при выходе.
 */
const KEY = 'home-stock:snapshot'
/** Меняется вместе с формой данных: старый снимок тогда не читается. */
const VERSION = 1
const SAVE_DELAY_MS = 1000
const HOME_PARTS = new Set(['sections', 'products', 'shopping-items', 'members'])

type QueryKey = readonly unknown[]

interface Snapshot {
  version: number
  userId: string
  queries: [key: QueryKey, data: unknown][]
}

let owner: string | null = null
let timer: ReturnType<typeof setTimeout> | undefined

function isSaved(key: QueryKey, data: unknown): boolean {
  // Пустой список домов не сохраняется: по нему приложение решило бы, что дома нет.
  if (key[0] === 'memberships') return Array.isArray(data) && data.length > 0
  return key[0] === 'hh' && HOME_PARTS.has(key[2] as string) && data !== undefined
}

function read(): Snapshot | null {
  const snapshot = readStoredJson(KEY) as Snapshot | null
  return snapshot?.version === VERSION && Array.isArray(snapshot.queries) ? snapshot : null
}

const remove = () => writeStored(KEY, null)

function save(): void {
  // Пока правки летят на сервер, в кэше оптимистичное состояние; снимок сохранится после ответа.
  if (!owner || queryClient.isMutating() > 0) return
  const queries = queryClient
    .getQueryCache()
    .getAll()
    .filter((query) => isSaved(query.queryKey, query.state.data))
    .map((query): Snapshot['queries'][number] => [query.queryKey, query.state.data])
  // Не записалось — следующий запуск просто начнётся с загрузки.
  writeStored(KEY, JSON.stringify({ version: VERSION, userId: owner, queries } satisfies Snapshot))
}

/** Восстановленные данные помечены временем 0: они сразу устаревшие и перечитываются. */
export function openSnapshot(userId: string): void {
  owner = userId
  const snapshot = read()
  if (snapshot?.userId !== userId) {
    remove()
    return
  }
  for (const [key, data] of snapshot.queries) {
    if (isSaved(key, data) && queryClient.getQueryData(key) === undefined) {
      queryClient.setQueryData(key, data, { updatedAt: 0 })
    }
  }
}

export function dropSnapshot(): void {
  owner = null
  clearTimeout(timer)
  remove()
}

queryClient.getQueryCache().subscribe(() => {
  if (!owner) return
  clearTimeout(timer)
  timer = setTimeout(save, SAVE_DELAY_MS)
})
