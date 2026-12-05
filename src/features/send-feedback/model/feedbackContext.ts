import type { NewFeedback } from '@/shared/api'

/** Названий, имён и почты здесь нет. */
export interface FeedbackEnvironment {
  version: string
  lang: string
  langSetting: string
  theme: string
  /** При теме «Как на устройстве» видно, какую рисовали. */
  systemDark: boolean
  accent: string
  colorSafe: boolean
  dotPlace: string
  minimal: boolean
  appIcon: string
  tips: boolean
  tourStep: number
  tourDone: number
  device: string
  system: string | null
  standalone: boolean
  viewport: { width: number; height: number }
  pixelRatio: number
  /** Крупный текст ломает вёрстку чаще всего. */
  fontSize: number
  online: boolean
  anonymous: boolean
  sections: number
  products: number
  shoppingItems: number
  /** null — список участников ещё не загружен. */
  members: number | null
}

/** Плоский объект с понятными ключами: в дашборде Supabase читается как есть. */
export function buildFeedbackContext(env: FeedbackEnvironment): NewFeedback['context'] {
  return {
    version: env.version,
    language: env.langSetting === 'auto' ? `${env.lang} (auto)` : env.lang,
    theme: env.theme === 'auto' ? `auto (${env.systemDark ? 'dark' : 'light'})` : env.theme,
    accent: env.accent,
    colorSafe: env.colorSafe,
    dotPlace: env.dotPlace,
    minimal: env.minimal,
    appIcon: env.appIcon,
    tips: env.tips,
    tour: env.tourStep >= env.tourDone ? 'done' : `step ${env.tourStep}`,
    device: env.device,
    system: env.system,
    standalone: env.standalone,
    screen: `${env.viewport.width}×${env.viewport.height} @${env.pixelRatio}x`,
    fontSize: env.fontSize,
    online: env.online,
    account: env.anonymous ? 'anonymous' : 'google',
    sections: env.sections,
    products: env.products,
    shoppingItems: env.shoppingItems,
    members: env.members,
  }
}
