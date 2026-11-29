import { isStandalone } from '../device'
import { readKoiPalette } from './koiPalette'
import { createKoiFlock, paintKoiRaster, rasterizeKoiFlock, resizeKoiFlock, stepKoiFlock, type KoiRaster } from './koiPond'
import { watchLowPower } from './lowPower'

/** Карпы медленные: 30 кадров в секунду хватает, а батарея целее. */
const FRAME_SECONDS = 1 / 30
/** Если кадр в среднем дольше бюджета, пруд переходит на 20 кадров. */
const SLOW_FRAME_SECONDS = 1 / 20
const FRAME_BUDGET_MS = 3
/** Сколько кадров усреднять, прежде чем судить о бюджете. */
const BUDGET_FRAMES = 30
/** Кадр браузера приходит чуть раньше или позже: два кадра по 1/60 с не должны оказаться короче 1/30. */
const FRAME_SLACK = 0.004

/**
 * Запускает пруд на холсте: стая плывёт, кадр рисуется 30 раз в секунду. На скрытой
 * вкладке кадры не считаются, при «Уменьшить движение» — один неподвижный кадр. В
 * установленном приложении карпы замирают и при низком заряде или энергосбережении
 * (lowPower.ts). Холст
 * следует размеру окна и теме (data-theme на <html>). Возвращает остановку — её вызывает
 * компонент, когда холст убирают.
 */
export function runKoiPond(canvas: HTMLCanvasElement, seed: number): () => void {
  const context = canvas.getContext('2d')
  if (!context) return () => {}
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const root = document.documentElement

  const measure = (): [number, number] => {
    const { width, height } = canvas.getBoundingClientRect()
    return [width || window.innerWidth, height || window.innerHeight]
  }
  const readPalette = () => {
    const style = getComputedStyle(canvas)
    return readKoiPalette((token) => style.getPropertyValue(token))
  }

  const flock = createKoiFlock(seed, ...measure())
  let palette = readPalette()
  let raster: KoiRaster | undefined
  let image: ImageData | undefined
  let frame = 0
  let lastTime = 0
  let pending = 0
  let interval = FRAME_SECONDS
  let budgetSpent = 0
  let budgetFrames = 0
  let lowPower = false

  function paint() {
    raster = rasterizeKoiFlock(flock, raster)
    const { width, height } = raster
    // Окно ещё без размера (свёрнуто, вкладка в фоне) — рисовать некуда; нарисуем после resize.
    if (!width || !height) return
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    if (!image || image.width !== width || image.height !== height) image = context!.createImageData(width, height)
    paintKoiRaster(raster, palette, image.data)
    context!.putImageData(image, 0, 0)
  }

  function watchBudget(spentMs: number) {
    if (interval === SLOW_FRAME_SECONDS) return
    budgetSpent += spentMs
    budgetFrames++
    if (budgetFrames < BUDGET_FRAMES) return
    if (budgetSpent / budgetFrames > FRAME_BUDGET_MS) interval = SLOW_FRAME_SECONDS
    budgetSpent = 0
    budgetFrames = 0
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick)
    pending += Math.min(0.1, (now - (lastTime || now)) / 1000)
    lastTime = now
    if (pending < interval - FRAME_SLACK) return
    const started = performance.now()
    stepKoiFlock(flock, pending)
    pending = 0
    paint()
    watchBudget(performance.now() - started)
  }

  /** Плывём, только когда вкладку видно, движение не уменьшено и телефону хватает заряда. */
  function syncMotion() {
    const animate = !reducedMotion.matches && !document.hidden && !lowPower
    if (animate && !frame) {
      lastTime = 0
      pending = 0
      frame = requestAnimationFrame(tick)
    } else if (!animate && frame) {
      cancelAnimationFrame(frame)
      frame = 0
    }
  }

  function resize() {
    resizeKoiFlock(flock, ...measure())
    paint()
  }

  const themeWatch = new MutationObserver(() => {
    palette = readPalette()
    paint()
  })

  paint()
  syncMotion()
  // Только в установленном приложении: его держат открытым дольше, чем вкладку.
  const stopPowerWatch = isStandalone()
    ? watchLowPower((low) => {
        lowPower = low
        syncMotion()
      })
    : () => {}
  themeWatch.observe(root, { attributes: true, attributeFilter: ['data-theme'] })
  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', syncMotion)
  reducedMotion.addEventListener('change', syncMotion)

  return () => {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    themeWatch.disconnect()
    window.removeEventListener('resize', resize)
    document.removeEventListener('visibilitychange', syncMotion)
    reducedMotion.removeEventListener('change', syncMotion)
    stopPowerWatch()
  }
}
