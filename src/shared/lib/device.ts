import type { Translate } from '@/shared/i18n'

/**
 * Короткая подпись устройства — «Safari · iPhone», «App · iPhone».
 * Без аккаунта каждый браузер — отдельный участник дома; подпись помогает понять,
 * кто есть кто в списке участников. В базу она пишется без перевода, одинаково для
 * всех языков; на язык участника её переводит localizeDevice.
 */
export function describeDevice(userAgent: string, flags: { standalone: boolean; brave: boolean }): string {
  const os = /iPhone/.test(userAgent)
    ? 'iPhone'
    : /iPad/.test(userAgent)
      ? 'iPad'
      : /Android/.test(userAgent)
        ? 'Android'
        : /Macintosh/.test(userAgent)
          ? 'Mac'
          : /Windows/.test(userAgent)
            ? 'Windows'
            : /Linux/.test(userAgent)
              ? 'Linux'
              : 'device'

  // Порядок важен: почти каждый браузер называет себя и Chrome, и Safari.
  const browser = flags.standalone
    ? 'App'
    : flags.brave
      ? 'Brave'
      : /YaBrowser/.test(userAgent)
        ? 'Yandex'
        : /Edg(e|A|iOS)?\//.test(userAgent)
          ? 'Edge'
          : /Firefox|FxiOS/.test(userAgent)
            ? 'Firefox'
            : /OPR\/|OPT\//.test(userAgent)
              ? 'Opera'
              : /Chrome\/|CriOS/.test(userAgent)
                ? 'Chrome'
                : /Safari\//.test(userAgent)
                  ? 'Safari'
                  : 'Browser'

  return `${browser} · ${os}`
}

/**
 * Приложение открыто с экрана «Домой» или в своём окне, а не во вкладке браузера.
 * Safari на iPhone сообщает это через navigator.standalone, остальные — через display-mode.
 */
export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean }
  return nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches
}

/**
 * У строк списков есть карандаш и крестик при наведении: мышь или тачпад — главный способ
 * указывать (то же условие, что в list.css). Тогда свайп мышью не нужен, а обучение говорит
 * про кнопки, а не про свайп.
 */
export function rowActionsOnHover(): boolean {
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches
}

/** В системе включено «Уменьшить движение». */
export const prefersReducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function currentDevice(): string {
  const nav = navigator as Navigator & { brave?: unknown }
  return describeDevice(nav.userAgent, { standalone: isStandalone(), brave: nav.brave !== undefined })
}

/** Подпись устройства на языке интерфейса. Понимает и подписи, записанные прежними версиями по-русски. */
export function localizeDevice(device: string, t: Translate): string {
  return device
    .split(' · ')
    .map((part) => {
      if (part === 'App' || part === 'Приложение') return t('device.app')
      if (part === 'Browser' || part === 'Браузер') return t('device.browser')
      if (part === 'device' || part === 'устройство') return t('device.unknown')
      return part
    })
    .join(' · ')
}

/**
 * Система и её основная версия — «iOS 18», «Android 15»; на компьютерах версии в строке
 * браузера нет или она неправдивая, поэтому там null. Нужна, чтобы разбирать отзывы.
 * Safari с iOS 26 пишет в строке «18_6», поэтому для iOS сначала берётся версия Safari.
 */
export function describeSystem(userAgent: string): string | null {
  if (/iPhone|iPad/.test(userAgent)) {
    const version = userAgent.match(/Version\/(\d+)/)?.[1] ?? userAgent.match(/OS (\d+)_/)?.[1]
    return version ? `iOS ${version}` : 'iOS'
  }
  const android = userAgent.match(/Android (\d+)/)?.[1]
  return android ? `Android ${android}` : null
}
