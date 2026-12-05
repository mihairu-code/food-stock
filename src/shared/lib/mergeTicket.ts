import { readStoredJson, writeStored } from './storage'

/** Билет переживает уход на страницу Google: после входа анонимный пользователь вливается в аккаунт. */
const KEY = 'home-stock:merge-ticket'

export interface MergeTicket {
  token: string
  userId: string
}

export function readMergeTicket(): MergeTicket | null {
  const ticket = readStoredJson(KEY) as Partial<MergeTicket> | null
  return ticket?.token && ticket.userId ? { token: ticket.token, userId: ticket.userId } : null
}

/** Без try намеренно: не сохранился билет — вход через Google не начинается, иначе данные устройства потерялись бы. */
export function saveMergeTicket(ticket: MergeTicket): void {
  localStorage.setItem(KEY, JSON.stringify(ticket))
}

export const clearMergeTicket = (): void => writeStored(KEY, null)
