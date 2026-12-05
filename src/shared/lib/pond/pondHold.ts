import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react'

/* Пока видна заставка загрузки, пруд ждёт; когда уходит последняя, пруд готов и дальше не прячется. */

let holds = 0
let ready = false
const listeners = new Set<() => void>()

/** На микрозадаче: когда одна заставка сменяет другую в одной отрисовке, старая отпускает пруд раньше, чем новая возьмёт. */
export function settlePond(): void {
  if (ready || holds > 0) return
  ready = true
  listeners.forEach((listener) => listener())
}

/** Возвращает «отпустить»; после того как пруд готов, ничего не делает. */
export function holdPond(): () => void {
  if (ready) return () => {}
  holds += 1
  let released = false
  return () => {
    if (released) return
    released = true
    holds -= 1
    queueMicrotask(settlePond)
  }
}

export const isPondReady = (): boolean => ready

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Эффект разметки: срабатывает раньше проверки пруда в usePondReady. */
export function useHoldPond(active: boolean): void {
  useLayoutEffect(() => (active ? holdPond() : undefined), [active])
}

/** Если первый экран без заставки (приветствие), пруд готов сразу. */
export function usePondReady(): boolean {
  const current = useSyncExternalStore(subscribe, isPondReady, isPondReady)
  useEffect(() => queueMicrotask(settlePond), [])
  return current
}
