import { readStored, writeStored } from '../storage'
import { DAY_MS } from '../time'

/** Точка отсчёта без аккаунта. */
const FIRST_SEEN_KEY = 'home-stock:first-seen'

function deviceFirstSeen(): number {
  const saved = Number(readStored(FIRST_SEEN_KEY))
  if (saved > 0) return saved
  writeStored(FIRST_SEEN_KEY, String(Date.now()))
  return Date.now()
}

/** От создания аккаунта, а без него — от первого запуска на устройстве. */
export function daysSinceStart(userCreatedAt: string | null, now: number): number {
  const since = userCreatedAt ? Date.parse(userCreatedAt) : deviceFirstSeen()
  return (now - since) / DAY_MS
}
