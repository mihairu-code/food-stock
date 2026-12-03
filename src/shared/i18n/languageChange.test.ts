import { afterEach, expect, it, vi } from 'vitest'

// Язык читается при загрузке модуля, поэтому окружение подменяется до импорта.
async function loadWithDevice(languages: string[]) {
  vi.resetModules()
  const device = { languages }
  vi.stubGlobal('navigator', device)
  vi.stubGlobal('window', new EventTarget())
  const i18n = await import('./index')
  return { i18n, device }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

it('«как на устройстве»: сменили язык системы — сменился и язык приложения', async () => {
  const { i18n, device } = await loadWithDevice(['ru-RU'])
  expect(i18n.getLang()).toBe('ru')

  device.languages = ['en-US']
  window.dispatchEvent(new Event('languagechange'))
  expect(i18n.getLang()).toBe('en')
})

it('язык, выбранный в настройках, за системой не идёт', async () => {
  const { i18n, device } = await loadWithDevice(['ru-RU'])
  i18n.setLangSetting('ja')

  device.languages = ['en-US']
  window.dispatchEvent(new Event('languagechange'))
  expect(i18n.getLang()).toBe('ja')
})
