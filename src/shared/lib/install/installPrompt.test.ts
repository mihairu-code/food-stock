import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { promptInstall, trackInstallPrompt, useCanPromptInstall } from './installPrompt'

/** Есть ли сейчас кнопка «Установить» — через тот же хук, что у карточки установки. */
function CanPrompt() {
  return String(useCanPromptInstall())
}
const buttonShown = () => renderToStaticMarkup(createElement(CanPrompt)) === 'true'

/** Событие Chrome, у которого можно ответить в системном окне. */
function offerInstall() {
  let answer: (outcome: 'accepted' | 'dismissed') => void = () => {}
  const event = Object.assign(new Event('beforeinstallprompt'), {
    prompt: vi.fn(() => Promise.resolve()),
    userChoice: new Promise<{ outcome: 'accepted' | 'dismissed' }>((resolve) => {
      answer = (outcome) => resolve({ outcome })
    }),
  })
  window.dispatchEvent(event)
  return { event, answer: (outcome: 'accepted' | 'dismissed') => answer(outcome) }
}

beforeEach(() => {
  // Тест идёт без браузера: событиям достаточно обычного EventTarget.
  vi.stubGlobal('window', new EventTarget())
  trackInstallPrompt()
})

afterEach(() => {
  window.dispatchEvent(new Event('appinstalled'))
  vi.unstubAllGlobals()
})

it('пока системное окно открыто, кнопка на месте; после «Отмена» уходит', async () => {
  const { event, answer } = offerInstall()
  expect(buttonShown()).toBe(true)

  const asking = promptInstall()
  await Promise.resolve()
  expect(event.prompt).toHaveBeenCalledOnce()
  expect(buttonShown()).toBe(true)

  // Второе нажатие, пока окно открыто, не вызывает prompt() ещё раз — он бы бросил ошибку.
  await promptInstall()
  expect(event.prompt).toHaveBeenCalledOnce()

  answer('dismissed')
  await asking
  expect(buttonShown()).toBe(false)
})

it('после установки кнопка уходит, а новое событие браузера её возвращает', async () => {
  const first = offerInstall()
  const asking = promptInstall()
  first.answer('accepted')
  await asking
  expect(buttonShown()).toBe(false)

  const second = offerInstall()
  expect(buttonShown()).toBe(true)
  const again = promptInstall()
  second.answer('dismissed')
  await again
  expect(second.event.prompt).toHaveBeenCalledOnce()
})

it('appinstalled убирает кнопку и без нажатия', () => {
  offerInstall()
  window.dispatchEvent(new Event('appinstalled'))
  expect(buttonShown()).toBe(false)
})
