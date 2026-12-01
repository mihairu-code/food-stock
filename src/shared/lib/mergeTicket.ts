import { readStoredJson, writeStored } from './storage'

/**
 * Билет слияния переживает уход на страницу Google: до входа им помечается
 * анонимный пользователь устройства, после входа он вливается в аккаунт.
 */
const KEY = 'home-stock:merge-ticket'

export interface MergeTicket {
  token: string
  /** Анонимный пользователь, для которого билет выдан. */
  userId: string
}

export function readMergeTicket(): MergeTicket | null {
  const ticket = readStoredJson(KEY) as Partial<MergeTicket> | null
  return ticket?.token && ticket.userId ? { token: ticket.token, userId: ticket.userId } : null
}

/**
 * Без try намеренно: не удалось сохранить билет — вход через Google не начинается
 * (ошибка уходит в тост), иначе данные устройства не перешли бы в аккаунт.
 */
export function saveMergeTicket(ticket: MergeTicket): void {
  localStorage.setItem(KEY, JSON.stringify(ticket))
}

export const clearMergeTicket = (): void => writeStored(KEY, null)
