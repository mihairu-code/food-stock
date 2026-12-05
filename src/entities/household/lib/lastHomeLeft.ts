import { readStored, writeStored } from '@/shared/lib/storage'
import { createStore, useStore } from '@/shared/lib/store'

/*
 * Домов не осталось не по решению владельца своего дома (ушёл сам, исключили, дом удалили):
 * тогда приложение не создаёт пустой дом молча, а спрашивает — создать свой или вступить.
 * Отметка переживает перезагрузку и снимается, как только дом снова появился.
 */
const KEY = 'home-stock:last-home-left'

const store = createStore(readStored(KEY) === 'on')

function setLastHomeLeft(left: boolean): void {
  writeStored(KEY, left ? 'on' : null)
  store.set(left)
}

export const markLastHomeLeft = (): void => setLastHomeLeft(true)

export const clearLastHomeLeft = (): void => setLastHomeLeft(false)

/** Для эффектов: отметку ставит эффект HouseholdGate, и следующий эффект того же прохода должен её видеть. */
export const isLastHomeLeft = (): boolean => store.get()

export const useLastHomeLeft = (): boolean => useStore(store)
