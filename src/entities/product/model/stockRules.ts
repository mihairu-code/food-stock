import type { ProductState } from '@/shared/api'

/**
 * Выводится из двух отметок, отдельного поля нет:
 * in — есть дома и не в покупках; low — ещё есть, но в покупках; out — закончилось.
 * Слово «мало» в интерфейсе не используем: плюс жмут и про запас.
 */
export type StockState = 'in' | 'low' | 'out'

export function stockState(product: ProductState): StockState {
  if (!product.is_available) return 'out'
  return product.to_buy ? 'low' : 'in'
}

/** Закончившийся продукт сам попадает в покупки, вернувшийся домой — уходит. У прежних версий это делает триггер products_sync_to_buy. */
export function withAvailability(available: boolean): ProductState {
  return { is_available: available, to_buy: !available }
}

export function withToBuy(product: ProductState, toBuy: boolean): ProductState {
  return { is_available: product.is_available, to_buy: toBuy }
}

export const PURCHASED: ProductState = { is_available: true, to_buy: false }

/** Вычеркнули, а не купили — значит, дома нет; иначе удаление не отличалось бы от галочки. */
export const DROPPED_FROM_LIST: ProductState = { is_available: false, to_buy: false }
