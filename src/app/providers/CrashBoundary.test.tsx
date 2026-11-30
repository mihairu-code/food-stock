import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

// Общие компоненты при загрузке читают тему из браузера.
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} })
vi.stubGlobal('window', { matchMedia: () => ({ matches: false, addEventListener: () => {} }) })
const { CrashBoundary, CrashScreen } = await import('./CrashBoundary')
const { translate } = await import('@/shared/i18n')

describe('экран при крахе', () => {
  it('ошибка отрисовки превращается в состояние границы, а не в белый экран', () => {
    expect(CrashBoundary.getDerivedStateFromError(new Error('сломалось'))).toEqual({ error: new Error('сломалось') })
    expect(CrashBoundary.getDerivedStateFromError('строка')).toEqual({ error: new Error('строка') })
  })

  it('на весь экран и во вкладке — перезагрузка, сброс снимка на устройстве и текст ошибки', () => {
    for (const place of ['app', 'tab'] as const) {
      const markup = renderToStaticMarkup(<CrashScreen place={place} error={new Error('Cannot read name')} />)
      expect(markup).toContain(translate('crash.reload'))
      expect(markup).toContain(translate('crash.reset'))
      expect(markup).toContain('Cannot read name')
    }
  })
})
