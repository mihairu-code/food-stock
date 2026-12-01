import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

/** Экран с выбранным фоном: пруд рисуется так, как его увидел бы React при запуске. */
async function renderPond(background: string | null, { loading = false } = {}) {
  vi.resetModules()
  vi.stubGlobal('localStorage', { getItem: (key: string) => (key === 'home-stock:background' ? background : null) })
  vi.stubGlobal('window', { matchMedia: () => ({ matches: false, addEventListener: () => {} }) })
  const frame = vi.fn()
  vi.stubGlobal('requestAnimationFrame', frame)
  const { holdPond, settlePond } = await import('@/shared/lib/pond/pondHold')
  if (loading) holdPond()
  settlePond()
  const { KoiPond } = await import('./KoiPond')
  return { markup: renderToStaticMarkup(<KoiPond />), frame }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('пруд и выбор фона', () => {
  it('при карпах — один холст, скрытый от скринридера', async () => {
    const { markup } = await renderPond(null)
    expect(markup).toBe('<canvas class="koi-pond" aria-hidden="true"></canvas>')
  })

  it('пока на экране заставка загрузки, холста нет: карпы появятся после неё', async () => {
    const { markup, frame } = await renderPond(null, { loading: true })
    expect(markup).toBe('')
    expect(frame).not.toHaveBeenCalled()
  })

  it('при точках и однотонном фоне холста нет и кадры не считаются', async () => {
    for (const background of ['dots', 'plain']) {
      const { markup, frame } = await renderPond(background)
      expect(markup).toBe('')
      expect(frame).not.toHaveBeenCalled()
    }
  })
})
