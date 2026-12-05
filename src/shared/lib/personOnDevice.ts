import { writeStored } from './storage'

/**
 * Ключи о человеке, а не об устройстве: выход и удаление аккаунта стирают их, чтобы на общем
 * компьютере следующий не нашёл чужого. Настройки вида, язык и подсказки остаются.
 * Новый ключ в localStorage — сюда или в DEVICE_KEYS теста personOnDevice.test.ts.
 */
export const PERSON_KEYS = [
  'home-stock:snapshot',
  'home-stock:profile-synced',
  'home-stock:name',
  'home-stock:household',
  'home-stock:collapsed-sections',
  'home-stock:visit-marked',
  'home-stock:merge-ticket',
  'home-stock:pending-invite',
  'home-stock:last-home-left',
] as const

export function forgetPersonOnDevice(): void {
  for (const key of PERSON_KEYS) writeStored(key, null)
}
