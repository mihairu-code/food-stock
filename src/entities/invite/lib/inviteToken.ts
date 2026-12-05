/** https://приложение/#join=<32 hex>: токен в якоре не уходит на сервер хостинга. */

import { readStored, writeStored } from '@/shared/lib/storage'

const PENDING_INVITE_KEY = 'home-stock:pending-invite'

export function inviteLink(token: string): string {
  return `${window.location.origin}/#join=${token}`
}

export function parseInviteToken(text: string): string | null {
  const match = text.match(/join=([0-9a-f]{32})(?![0-9a-f])/i) ?? text.trim().match(/^([0-9a-f]{32})$/i)
  return match ? match[1].toLowerCase() : null
}

/** Из адреса или отложенный перед уходом на страницу Google (после возврата якоря уже нет). */
export function readInviteToken(): string | null {
  return parseInviteToken(window.location.hash) ?? readStored(PENDING_INVITE_KEY)
}

/** Ссылку вставили в открытую вкладку: меняется только якорь, страница не перезагружается. */
export function onInviteLinkOpened(join: (token: string) => void): () => void {
  const check = () => {
    const token = parseInviteToken(window.location.hash)
    if (token) join(token)
  }
  window.addEventListener('hashchange', check)
  return () => window.removeEventListener('hashchange', check)
}

/** Без хранилища после входа через Google ссылку придётся открыть снова. */
export function rememberInviteToken(): void {
  const token = parseInviteToken(window.location.hash)
  if (token) writeStored(PENDING_INVITE_KEY, token)
}

/** Чтобы токен не остался в истории и не сработал повторно. */
export function clearInviteToken(): void {
  writeStored(PENDING_INVITE_KEY, null)
  if (window.location.hash.includes('join=')) {
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
  }
}
