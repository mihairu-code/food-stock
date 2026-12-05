import type { Translate } from '@/shared/i18n'

/** «Safari · iPhone». Пишется в базу без перевода; на язык участника переводит localizeDevice. */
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

/** Safari на iPhone сообщает это через navigator.standalone, остальные — через display-mode. */
export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean }
  return nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches
}

/** Мышь или тачпад — главный способ указывать (то же условие, что в list.css): у строк карандаш и крестик при наведении. */
export function rowActionsOnHover(): boolean {
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches
}

export const prefersReducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function currentDevice(): string {
  const nav = navigator as Navigator & { brave?: unknown }
  return describeDevice(nav.userAgent, { standalone: isStandalone(), brave: nav.brave !== undefined })
}

/** Понимает и подписи, записанные прежними версиями по-русски. */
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
 * «iOS 18», «Android 15»; на компьютерах версия в строке браузера ненадёжна — null.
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
