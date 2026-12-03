import type { MessageKey, Params } from '@/shared/i18n'

/** Ошибка сервера с кодом и подсказкой базы: по ним приложение отличает предел от сбоя. */
export class BackendError extends Error {
  readonly code?: string
  readonly hint?: string

  constructor(message: string, code?: string, hint?: string) {
    super(message)
    this.name = 'BackendError'
    this.code = code
    this.hint = hint
  }
}

const LIMIT_MESSAGES: Record<string, MessageKey> = {
  sections: 'limit.sections',
  products: 'limit.products',
  shopping_items: 'limit.shopping_items',
  household_invites: 'limit.household_invites',
  households: 'limit.households',
  memberships: 'limit.memberships',
}

/**
 * Упёрлись в предел базы (миграция 0017): какой тост показать вместо «не удалось».
 * Подсказка базы — «что:сколько», например «products:300».
 */
export function limitMessage(error: unknown): { key: MessageKey; params: Params } | null {
  if (!(error instanceof BackendError) || error.code !== 'LM429' || !error.hint) return null
  const [what, count] = error.hint.split(':')
  const key = LIMIT_MESSAGES[what]
  return key ? { key, params: { count: Number(count) } } : null
}
