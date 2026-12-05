import { APP_ICONS, appIconFiles, DEFAULT_APP_ICON, type AppIcon } from './appIcons'
import { readStored, writeStored } from './storage'
import { createStore, useStore } from './store'

/** 'auto' — тема берётся из настроек устройства. */
const THEMES = ['auto', 'light', 'dark'] as const
export type ThemeSetting = (typeof THEMES)[number]

/** В порядке кружков в настройках; цвета — в app/styles/tokens.css. */
export const ACCENTS = ['green', 'forest', 'petrol', 'blue', 'slate', 'violet', 'rose', 'coral', 'mustard', 'graphite'] as const
export type Accent = (typeof ACCENTS)[number]

/* Убранные акценты и их замена; ту же замену делает скрипт в index.html до первой отрисовки. */
const RETIRED_ACCENTS = new Map<string, Accent>([['teal', 'petrol']])

export const DOT_PLACES = ['icon-right', 'icon-left', 'after-name'] as const
export type DotPlace = (typeof DOT_PLACES)[number]

export const BACKGROUNDS = ['koi', 'dots', 'plain'] as const
export type Background = (typeof BACKGROUNDS)[number]

interface Appearance {
  theme: ThemeSetting
  accent: Accent
  icon: AppIcon
  colorSafe: boolean
  dotPlace: DotPlace
  minimal: boolean
  background: Background
}

/* Те же ключи читает скрипт в index.html: тема ставится до первой отрисовки, без мигания. */
const THEME_KEY = 'home-stock:theme'
const ACCENT_KEY = 'home-stock:accent'
const ICON_KEY = 'home-stock:app-icon'
/* Система не сообщает вебу о нарушениях цветового зрения, поэтому режим только ручной. */
const COLOR_SAFE_KEY = 'home-stock:color-safe'
const DOT_PLACE_KEY = 'home-stock:dot-place'
const MINIMAL_KEY = 'home-stock:minimal'
/* Ключ читает и скрипт в index.html: фон не мигает точками перед карпами. */
const BACKGROUND_KEY = 'home-stock:background'

const systemDark = window.matchMedia('(prefers-color-scheme: dark)')

/** Убранный акцент заменяется и перезаписывается, чтобы замена случилась один раз. */
function readAccent(): Accent {
  const stored = readStored(ACCENT_KEY)
  const replacement = stored === null ? undefined : RETIRED_ACCENTS.get(stored)
  if (replacement) {
    writeStored(ACCENT_KEY, replacement)
    return replacement
  }
  return ACCENTS.includes(stored as Accent) ? (stored as Accent) : 'green'
}

function read(): Appearance {
  const theme = readStored(THEME_KEY)
  const icon = readStored(ICON_KEY)
  const dotPlace = readStored(DOT_PLACE_KEY)
  const background = readStored(BACKGROUND_KEY)
  return {
    theme: theme === 'light' || theme === 'dark' ? theme : 'auto',
    accent: readAccent(),
    icon: APP_ICONS.includes(icon as AppIcon) ? (icon as AppIcon) : DEFAULT_APP_ICON,
    colorSafe: readStored(COLOR_SAFE_KEY) === 'on',
    dotPlace: DOT_PLACES.includes(dotPlace as DotPlace) ? (dotPlace as DotPlace) : 'icon-right',
    minimal: readStored(MINIMAL_KEY) === 'on',
    background: BACKGROUNDS.includes(background as Background) ? (background as Background) : 'koi',
  }
}

const store = createStore<Appearance>(read())

/** iPhone берёт apple-touch-icon при «На экран Домой», Android — иконку манифеста при установке: сменить иконку сразу веб-приложение не может. */
function applyIcon(icon: AppIcon): void {
  const files = appIconFiles(icon)
  const links: [string, string][] = [
    ['icon', files.svg],
    ['apple-touch-icon', files.touch],
    // Ссылку на манифест vite-plugin-pwa добавляет только в сборке.
    ['manifest', files.manifest],
  ]
  for (const [rel, file] of links) {
    const link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
    if (link) link.href = `/${file}`
  }
}

/** Атрибуты для стилей и цвет системной панели вокруг приложения. */
function apply(): void {
  const { theme, accent, icon, colorSafe, dotPlace, minimal, background } = store.get()
  const root = document.documentElement
  root.dataset.theme = theme === 'auto' ? (systemDark.matches ? 'dark' : 'light') : theme
  root.dataset.accent = accent
  root.toggleAttribute('data-color-safe', colorSafe)
  root.dataset.dotPlace = dotPlace
  root.toggleAttribute('data-minimal', minimal)
  root.dataset.background = background

  const panelColor = getComputedStyle(root).getPropertyValue('--bg').trim()
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    meta.removeAttribute('media')
    meta.content = panelColor
  }
  applyIcon(icon)
}

export function startAppearance(): void {
  apply()
  systemDark.addEventListener('change', apply)
}

export function setTheme(theme: ThemeSetting): void {
  writeStored(THEME_KEY, theme === 'auto' ? null : theme)
  store.set({ ...store.get(), theme })
  apply()
}

export function setAccent(accent: Accent): void {
  writeStored(ACCENT_KEY, accent === 'green' ? null : accent)
  store.set({ ...store.get(), accent })
  apply()
}

export function setAppIcon(icon: AppIcon): void {
  writeStored(ICON_KEY, icon === DEFAULT_APP_ICON ? null : icon)
  store.set({ ...store.get(), icon })
  apply()
}

export function setColorSafe(colorSafe: boolean): void {
  writeStored(COLOR_SAFE_KEY, colorSafe ? 'on' : null)
  store.set({ ...store.get(), colorSafe })
  apply()
}

export function setDotPlace(dotPlace: DotPlace): void {
  writeStored(DOT_PLACE_KEY, dotPlace === 'icon-right' ? null : dotPlace)
  store.set({ ...store.get(), dotPlace })
  apply()
}

export function setMinimal(minimal: boolean): void {
  writeStored(MINIMAL_KEY, minimal ? 'on' : null)
  store.set({ ...store.get(), minimal })
  apply()
}

export function setBackground(background: Background): void {
  writeStored(BACKGROUND_KEY, background === 'koi' ? null : background)
  store.set({ ...store.get(), background })
  apply()
}

export const useAppearance = () => useStore(store)
