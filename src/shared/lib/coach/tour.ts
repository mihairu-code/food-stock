import { createStore, useStore } from '../store'
import { readStored, writeStored } from '../storage'

const KEY = 'home-stock:tour'

/** Добавить продукт; продукт, плюс и «Покупки»; галочка и «Добавить»; свайп; новый раздел и карандаш раздела. */
export const TOUR_STEPS = 5
export const TOUR_DONE = TOUR_STEPS + 1

/** Шаг дальше «пройдено» — обучение пройдено в версии, где шагов было больше: заново не показываем. */
export function parseTourStep(raw: string | null): number {
  const step = Number(raw)
  if (!Number.isInteger(step) || step < 1) return 1
  return Math.min(step, TOUR_DONE)
}

export const afterTourStep = (current: number, done: number): number =>
  done === current ? Math.min(current + 1, TOUR_DONE) : current

const store = createStore<number>(parseTourStep(readStored(KEY)))

export function completeTourStep(step: number): void {
  const next = afterTourStep(store.get(), step)
  if (next === store.get()) return
  store.set(next)
  writeStored(KEY, String(next))
}

export function restartTour(): void {
  store.set(1)
  writeStored(KEY, '1')
}

export const useTourStep = () => useStore(store)
