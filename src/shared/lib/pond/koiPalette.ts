import {
  KOI_BLACK,
  KOI_CODES,
  KOI_EYE,
  KOI_EYE_SHINE,
  KOI_FIN_BASE,
  KOI_FIN_GOLD,
  KOI_FIN_WHITE,
  KOI_GOLD,
  KOI_RED,
  KOI_RIPPLE,
  KOI_SHADOW,
  KOI_WHITE,
  type KoiPalette,
  type Rgba,
} from './koiPond'

/** Токен цвета (tokens.css) для каждого кода клетки растра. */
const COLOR_TOKENS: Record<number, string> = {
  [KOI_WHITE]: '--koi-white',
  [KOI_RED]: '--koi-red',
  [KOI_BLACK]: '--koi-black',
  [KOI_GOLD]: '--koi-gold',
  [KOI_FIN_WHITE]: '--koi-fin-white',
  [KOI_FIN_GOLD]: '--koi-fin-gold',
  [KOI_FIN_BASE]: '--koi-fin-base',
  [KOI_EYE]: '--koi-eye',
  [KOI_SHADOW]: '--koi-shadow',
  [KOI_RIPPLE]: '--koi-ripple',
  [KOI_EYE_SHINE]: '--koi-eye-shine',
}

const TRANSPARENT: Rgba = [0, 0, 0, 0]

/** Цвет токена: #rgb, #rrggbb или rgb(r g b / a%) — так цвета записаны в tokens.css. */
export function parseKoiColor(value: string): Rgba {
  const text = value.trim()
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text)
  if (hex) {
    const digits = hex[1].length === 3 ? [...hex[1]].map((d) => d + d).join('') : hex[1]
    const channel = (at: number) => parseInt(digits.slice(at, at + 2), 16)
    return [channel(0), channel(2), channel(4), 255]
  }
  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[,/]\s*([\d.]+)(%?))?\s*\)$/i.exec(text)
  if (!rgb) return TRANSPARENT
  const alpha = rgb[4] === undefined ? 1 : Number(rgb[4]) / (rgb[5] ? 100 : 1)
  return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), Math.round(alpha * 255)]
}

/** Темнее (k > 0, к чёрному) или светлее (k < 0, к белому) на долю k; прозрачность та же. */
function mix(rgb: Rgba, k: number): Rgba {
  const channel = (v: number) => Math.round(k > 0 ? v * (1 - k) : v + (255 - v) * -k)
  return [channel(rgb[0]), channel(rgb[1]), channel(rgb[2]), rgb[3]]
}

/**
 * Палитра пруда из токенов --koi-* текущей темы. read — значение токена по имени
 * (getComputedStyle(...).getPropertyValue). Тона блика, тени, линии, кромки и луча —
 * доли затемнения из тех же токенов: в тёмной теме свет мягче, а кромка светлее тела.
 */
export function readKoiPalette(read: (token: string) => string): KoiPalette {
  const number = (token: string) => Number(read(token)) || 0
  const [shine, shadow, line, ray, edge, edgeWhite] = [
    '--koi-tone-shine',
    '--koi-tone-shadow',
    '--koi-tone-line',
    '--koi-tone-ray',
    '--koi-tone-edge',
    '--koi-tone-edge-white',
  ].map(number)
  const tones: KoiPalette['tones'] = [{ shades: [TRANSPARENT], edge: TRANSPARENT, ray: TRANSPARENT }]
  for (let code = 1; code <= KOI_CODES; code++) {
    const base = parseKoiColor(read(COLOR_TOKENS[code]))
    tones[code] = {
      shades: [base, mix(base, shine), mix(base, shadow), mix(base, line)],
      edge: mix(base, code === KOI_WHITE ? edgeWhite : edge),
      ray: mix(base, ray),
    }
  }
  return { alpha: number('--koi-alpha'), tones }
}
