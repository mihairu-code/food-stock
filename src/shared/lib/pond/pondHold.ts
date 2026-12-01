import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react'

/* Карпы появляются, когда приложение загрузилось: пока на экране заставка (холодильник,
   полки, список), фон однотонный, иначе карпы плавали бы вокруг картинки загрузки.
   Каждая заставка придерживает пруд, пока видна; когда уходит последняя, пруд готов —
   и дальше уже не прячется, даже если позже что-то снова грузится (смена дома). */

let holds = 0
let ready = false
const listeners = new Set<() => void>()

/** Проверка, свободен ли пруд. Её откладывают на микрозадачу: когда одна заставка сменяет
    другую в одной отрисовке, старая отпускает пруд раньше, чем новая его возьмёт. */
export function settlePond(): void {
  if (ready || holds > 0) return
  ready = true
  listeners.forEach((listener) => listener())
}

/** Придержать пруд; возвращает «отпустить». После того как пруд готов, ничего не делает. */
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

/** Заставка загрузки: пока active, пруд ждёт. Эффект разметки — он срабатывает раньше,
    чем пруд проверит, есть ли заставки (обычный эффект в usePondReady). */
export function useHoldPond(active: boolean): void {
  useLayoutEffect(() => (active ? holdPond() : undefined), [active])
}

/** Загрузилось ли приложение. Если первый экран без заставки (приветствие), пруд готов сразу. */
export function usePondReady(): boolean {
  const current = useSyncExternalStore(subscribe, isPondReady, isPondReady)
  useEffect(() => queueMicrotask(settlePond), [])
  return current
}
