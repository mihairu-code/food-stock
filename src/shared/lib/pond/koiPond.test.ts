import { describe, expect, it } from 'vitest'
import { parseKoiColor, readKoiPalette } from './koiPalette'
import {
  createKoiFlock,
  KOI_BLACK,
  KOI_GOLD,
  KOI_PIXEL,
  KOI_RED,
  KOI_SHADOW,
  KOI_WHITE,
  paintKoiRaster,
  rasterizeKoiFlock,
  stepKoiFlock,
} from './koiPond'

/** Пруд размером с iPhone через dt секунд плавания кадрами по 1/30 с. */
function swim(seed: number, seconds: number) {
  const flock = createKoiFlock(seed, 390, 844)
  for (let t = 0; t < seconds; t += 1 / 30) stepKoiFlock(flock, 1 / 30)
  return rasterizeKoiFlock(flock)
}

describe('пруд с карпами', () => {
  it('растр детерминирован: одно зерно — те же карпы на том же месте', () => {
    const first = swim(42, 3)
    const second = swim(42, 3)
    expect(second.code).toEqual(first.code)
    expect(second.shade).toEqual(first.shade)
    expect(second.edge).toEqual(first.edge)
    expect(swim(43, 3).code).not.toEqual(first.code)
  })

  it('сетка — в клетках по 3 px и следует размеру пруда', () => {
    const raster = rasterizeKoiFlock(createKoiFlock(7, 320, 568))
    expect(raster.width).toBe(Math.ceil(320 / KOI_PIXEL))
    expect(raster.height).toBe(Math.ceil(568 / KOI_PIXEL))
    expect(raster.code).toHaveLength(raster.width * raster.height)
  })

  it('в пруду пять пород: белые с красным, чёрные пятна, золотой огон и тени на дне', () => {
    const codes = new Set(swim(5, 1).code)
    for (const code of [KOI_WHITE, KOI_RED, KOI_BLACK, KOI_GOLD, KOI_SHADOW]) expect(codes).toContain(code)
  })

  it('палитра из токенов: тело с прозрачностью --koi-alpha, вода прозрачная', () => {
    const tokens: Record<string, string> = { '--koi-alpha': '0.429', '--koi-white': '#fbfaf4', '--koi-shadow': 'rgb(38 52 46 / 12%)' }
    const palette = readKoiPalette((token) => tokens[token] ?? '#000')
    const raster = rasterizeKoiFlock(createKoiFlock(5, 390, 844))
    const pixels = new Uint8ClampedArray(raster.width * raster.height * 4)
    paintKoiRaster(raster, palette, pixels)
    const water = raster.code.indexOf(0)
    expect(pixels[water * 4 + 3]).toBe(0)
    const white = raster.code.findIndex((code, i) => code === KOI_WHITE && !raster.edge[i])
    expect(pixels[white * 4 + 3]).toBe(Math.round(0.429 * 255))
  })

  it('цвета токенов читаются в hex и rgb()', () => {
    expect(parseKoiColor('#fbfaf4')).toEqual([251, 250, 244, 255])
    expect(parseKoiColor('#fff')).toEqual([255, 255, 255, 255])
    expect(parseKoiColor(' rgb(38 52 46 / 12%) ')).toEqual([38, 52, 46, 31])
    expect(parseKoiColor('rgba(0, 0, 0, 0.38)')).toEqual([0, 0, 0, 97])
    expect(parseKoiColor('')).toEqual([0, 0, 0, 0])
  })
})
