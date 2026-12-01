import { createStore, useStore } from '../store'
import { readStored, writeStored } from '../storage'

/** Какой шаг обучения следующий на этом устройстве. */
const KEY = 'home-stock:tour'

/**
 * Обучение — пять окон подряд: добавить продукт; продукт, плюс и вкладка «Покупки»;
 * галочка и «Добавить» в покупках; свайп; новый раздел и карандаш раздела.
 */
export const TOUR_STEPS = 5
/** Обучение пройдено: шагов больше нет. */
export const TOUR_DONE = TOUR_STEPS + 1

/**
 * Разбор сохранённого: без записи или с мусором — обучение с начала. Шаг дальше «пройдено»
 * значит, что обучение пройдено в версии, где шагов было больше: заново его не показываем.
 */
export function parseTourStep(raw: string | null): number {
  const step = Number(raw)
  if (!Number.isInteger(step) || step < 1) return 1
  return Math.min(step, TOUR_DONE)
}

/** Следующий шаг после того, как закрыли окно шага `done`; чужой шаг ничего не двигает. */
export const afterTourStep = (current: number, done: number): number =>
  done === current ? Math.min(current + 1, TOUR_DONE) : current

// Без хранилища после перезагрузки обучение начнётся с начала.
const store = createStore<number>(parseTourStep(readStored(KEY)))

/** Окно шага закрыто — обучение идёт дальше. */
export function completeTourStep(step: number): void {
  const next = afterTourStep(store.get(), step)
  if (next === store.get()) return
  store.set(next)
  writeStored(KEY, String(next))
}

/** «Пройти обучение заново». */
export function restartTour(): void {
  store.set(1)
  writeStored(KEY, '1')
}

export const useTourStep = () => useStore(store)
