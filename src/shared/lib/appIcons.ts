/** Иконки на выбор. Список читает и vite.config.ts, поэтому здесь только данные, без браузерных API. */
export const APP_ICONS = [
  'checklist',
  'checklistDark',
  'boxLeaf',
  'checklistGreen',
  'check',
  'grid',
  'boxDark',
] as const
export type AppIcon = (typeof APP_ICONS)[number]

export const DEFAULT_APP_ICON: AppIcon = 'checklist'

export interface AppIconFiles {
  /** Скруглённый SVG: вкладка браузера и плитка в настройках. */
  svg: string
  /** 180×180 для экрана «Домой» iPhone. */
  touch: string
  small: string
  large: string
  maskable: string
  manifest: string
}

/** Пути от корня сайта. Иконка по умолчанию — в корне под прежними именами: на них ссылаются уже установленные приложения. */
export function appIconFiles(icon: AppIcon): AppIconFiles {
  if (icon === DEFAULT_APP_ICON) {
    return {
      svg: 'favicon.svg',
      touch: 'apple-touch-icon.png',
      small: 'pwa-192.png',
      large: 'pwa-512.png',
      maskable: 'pwa-maskable-512.png',
      manifest: 'manifest.webmanifest',
    }
  }
  const base = `icons/${icon}`
  return {
    svg: `${base}.svg`,
    touch: `${base}-180.png`,
    small: `${base}-192.png`,
    large: `${base}-512.png`,
    maskable: `${base}-maskable-512.png`,
    manifest: `manifest-${icon}.webmanifest`,
  }
}
