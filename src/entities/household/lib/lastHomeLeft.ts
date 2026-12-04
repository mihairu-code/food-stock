import { readStored, writeStored } from '@/shared/lib/storage'
import { createStore, useStore } from '@/shared/lib/store'

/*
 * Домов не осталось не по решению владельца своего дома: человек сам ушёл из единственного
 * чужого дома, его исключили или этот дом удалили. Тогда приложение не создаёт пустой дом
 * молча, а спрашивает — создать свой или вступить по ссылке (дополнение к решению 0027).
 * Отметка живёт на устройстве, чтобы вопрос пережил перезагрузку, и снимается, как только
 * дом снова появился. Первый запуск и «Очистить дом» у владельца её не ставят.
 */
const KEY = 'home-stock:last-home-left'

const store = createStore(readStored(KEY) === 'on')

function setLastHomeLeft(left: boolean): void {
  writeStored(KEY, left ? 'on' : null)
  store.set(left)
}

export const markLastHomeLeft = (): void => setLastHomeLeft(true)

export const clearLastHomeLeft = (): void => setLastHomeLeft(false)

/**
 * Стоит ли отметка сейчас. Для эффектов: отметку ставит эффект HouseholdGate, и эффект,
 * идущий следом в том же проходе, должен её уже видеть, а не значение с отрисовки.
 */
export const isLastHomeLeft = (): boolean => store.get()

/** Стоит ли отметка; экран перерисуется, когда её поставят или снимут. */
export const useLastHomeLeft = (): boolean => useStore(store)
