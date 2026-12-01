import { readStored, writeStored } from '../storage'

/** Когда приложение впервые открыли на этом устройстве — запасная точка отсчёта без аккаунта. */
const FIRST_SEEN_KEY = 'home-stock:first-seen'
const DAY_MS = 24 * 60 * 60 * 1000

/** Без хранилища человек каждый раз новый. */
function deviceFirstSeen(): number {
  const saved = Number(readStored(FIRST_SEEN_KEY))
  if (saved > 0) return saved
  writeStored(FIRST_SEEN_KEY, String(Date.now()))
  return Date.now()
}

/** Сколько дней человек с приложением: от создания аккаунта, а без него — от первого запуска на устройстве. */
export function daysSinceStart(userCreatedAt: string | null): number {
  const since = userCreatedAt ? Date.parse(userCreatedAt) : deviceFirstSeen()
  return (Date.now() - since) / DAY_MS
}
