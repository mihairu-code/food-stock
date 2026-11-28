import { expect, it } from 'vitest'
import { buildFeedbackContext, type FeedbackEnvironment } from './feedbackContext'

const ENV: FeedbackEnvironment = {
  version: '1.5.0',
  lang: 'ru',
  langSetting: 'auto',
  theme: 'auto',
  systemDark: true,
  accent: 'green',
  colorSafe: false,
  dotPlace: 'icon-right',
  minimal: false,
  appIcon: 'checklist',
  tips: true,
  tourStep: 6,
  tourDone: 6,
  device: 'App · iPhone',
  system: 'iOS 26',
  standalone: true,
  viewport: { width: 393, height: 852 },
  pixelRatio: 3,
  fontSize: 16,
  online: true,
  anonymous: true,
  sections: 4,
  products: 23,
  shoppingItems: 2,
  members: null,
}

it('снимок читается в дашборде как есть: «как на устройстве» раскрыто, обучение — пройдено или шаг', () => {
  expect(buildFeedbackContext(ENV)).toEqual({
    version: '1.5.0',
    language: 'ru (auto)',
    theme: 'auto (dark)',
    accent: 'green',
    colorSafe: false,
    dotPlace: 'icon-right',
    minimal: false,
    appIcon: 'checklist',
    tips: true,
    tour: 'done',
    device: 'App · iPhone',
    system: 'iOS 26',
    standalone: true,
    screen: '393×852 @3x',
    fontSize: 16,
    online: true,
    account: 'anonymous',
    sections: 4,
    products: 23,
    shoppingItems: 2,
    members: null,
  })
})

it('выбранные вручную язык и тема — без пометки, незаконченное обучение — номер шага, аккаунт — google', () => {
  const context = buildFeedbackContext({ ...ENV, langSetting: 'en', lang: 'en', theme: 'light', tourStep: 3, anonymous: false })
  expect(context).toMatchObject({ language: 'en', theme: 'light', tour: 'step 3', account: 'google' })
})

it('снимок укладывается в предел базы с запасом (4000 байт)', () => {
  expect(new TextEncoder().encode(JSON.stringify(buildFeedbackContext(ENV))).length).toBeLessThan(1000)
})
