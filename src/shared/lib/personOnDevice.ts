import { writeStored } from './storage'

/**
 * Что лежит на устройстве о человеке, а не об устройстве: почта и id (подпись профиля), имя,
 * выбранный дом, свёрнутые разделы, отметка визита, билет слияния, отложенная ссылка,
 * отметка «домов не осталось».
 * Снимок дома стирает сам snapshot.ts. Выход из аккаунта и удаление аккаунта стирают всё это,
 * чтобы на общем компьютере следующий человек не нашёл чужого в хранилище браузера.
 * Настройки вида, язык и подсказки — про устройство и остаются.
 *
 * Новый ключ в localStorage — добавьте сюда или в DEVICE_KEYS теста personOnDevice.test.ts.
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

/** Стирает с устройства всё, что связано с вышедшим человеком. */
export function forgetPersonOnDevice(): void {
  for (const key of PERSON_KEYS) writeStored(key, null)
}
