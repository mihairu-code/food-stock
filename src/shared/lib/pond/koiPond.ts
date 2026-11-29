/* Пруд с карпами за содержимым: стая, растр и рисование, без React и без DOM.
   Стая плавает в координатах экрана (px), растр — сетка «пикселей» KOI_PIXEL × KOI_PIXEL,
   а рисование переводит сетку в RGBA для одного <canvas> в разрешении сетки. Палитру
   (токены --koi-* в tokens.css) читает koiPalette.ts, цикл кадров — runKoiPond.ts. */

/** Размер «пикселя» карпа, px. Холст считается в клетках и растягивается CSS без сглаживания. */
export const KOI_PIXEL = 3

/** Породы — по одной на карпа, в этом порядке. Узор считается шумом по телу, у каждого карпа свой. */
const BREEDS = [
  { id: 'kohaku', fin: 5, finBase: false, sheen: false },
  { id: 'tancho', fin: 5, finBase: false, sheen: false },
  { id: 'sanke', fin: 5, finBase: true, sheen: false },
  { id: 'showa', fin: 5, finBase: true, sheen: false },
  { id: 'ogon', fin: 6, finBase: false, sheen: true },
] as const

type Breed = (typeof BREEDS)[number]

/* Коды клеток растра. 1–4 — тело (белый, красный, чёрный, золотой); 5–7 — плавники и усики
   (белые, золотые, чёрное основание грудного плавника); 8 глаз, 9 тень на дне, 10 круги
   на воде, 11 блик в глазу. 0 — пустая вода. */
export const KOI_WHITE = 1
export const KOI_RED = 2
export const KOI_BLACK = 3
export const KOI_GOLD = 4
export const KOI_FIN_WHITE = 5
export const KOI_FIN_GOLD = 6
export const KOI_FIN_BASE = 7
export const KOI_EYE = 8
export const KOI_SHADOW = 9
export const KOI_RIPPLE = 10
export const KOI_EYE_SHINE = 11
export const KOI_CODES = 11

const isBody = (code: number) => code >= KOI_WHITE && code <= KOI_GOLD
const isFin = (code: number) => code >= KOI_FIN_WHITE && code <= KOI_FIN_BASE

/* Светотень клетки тела: 0 обычный цвет, 1 блик, 2 тень, 3 линия (жабры, спинной плавник).
   У плавника в тех же битах: 0–1 — направление луча, 2–3 — насколько далеко от основания
   (к краю светлее и прозрачнее), бит 4 — клетка лежит на луче. */
const SHADE_SHINE = 1
const SHADE_DARK = 2
const SHADE_LINE = 3
const FIN_RAY = 16
const finFade = (shade: number) => (shade >> 2) & 3

interface Point {
  x: number
  y: number
}

/** Точка позвоночника: положение, направление к голове (tx, ty), нормаль, доля длины и радиус тела. */
interface SpinePoint extends Point {
  tx: number
  ty: number
  nx: number
  ny: number
  t: number
  r: number
}

interface Koi {
  breed: Breed
  /** Длина тела, px. */
  length: number
  /** Зерно узора — пятна у каждого карпа свои. */
  pattern: number
  x: number
  y: number
  angle: number
  speed: number
  turn: number
  /** Фаза волны по телу и взмахов плавников. */
  phase: number
  /** След головы: тело изгибается по нему, как настоящее. */
  trail: Point[]
}

interface Ripple extends Point {
  age: number
}

export interface KoiFlock {
  width: number
  height: number
  fish: Koi[]
  ripples: Ripple[]
  nextRipple: number
  random: () => number
}

const KOI_COUNT = 5
const TRAIL_LIMIT = 150
const RIPPLE_LIFE = 3.2

/** Детерминированный генератор: одно зерно — та же стая и то же плавание. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

const valueHash = (x: number, y: number, s: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453
  return h - Math.floor(h)
}

/** Плавный шум значений: пятна узора. */
function noise(x: number, y: number, s: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const a = valueHash(xi, yi, s)
  const b = valueHash(xi + 1, yi, s)
  const c = valueHash(xi, yi + 1, s)
  const d = valueHash(xi + 1, yi + 1, s)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

/** Направление вектора на экране (y вниз): 0 «—», 1 «\», 2 «|», 3 «/». */
function rayDirection(x: number, y: number): number {
  let angle = Math.atan2(y, x)
  if (angle < 0) angle += Math.PI
  return Math.round(angle / (Math.PI / 4)) % 4
}

function createKoi(index: number, flock: Pick<KoiFlock, 'width' | 'height' | 'random'>): Koi {
  const { random, width, height } = flock
  const length = 96 + random() * 50
  const koi: Koi = {
    breed: BREEDS[index % BREEDS.length],
    length,
    pattern: random() * 50,
    x: 40 + random() * Math.max(0, width - 80),
    y: 60 + random() * Math.max(0, height - 160),
    angle: random() * Math.PI * 2,
    speed: 13 + random() * 11,
    turn: 0,
    phase: random() * 6,
    trail: [],
  }
  for (let d = 0; d <= length + 12; d += 2) {
    koi.trail.push({ x: koi.x - Math.cos(koi.angle) * d, y: koi.y - Math.sin(koi.angle) * d })
  }
  return koi
}

/** Стая из пяти карпов разных пород в пруду размером с экран. */
export function createKoiFlock(seed: number, width: number, height: number): KoiFlock {
  const flock = { width, height, random: seededRandom(seed) }
  const fish = Array.from({ length: KOI_COUNT }, (_, index) => createKoi(index, flock))
  return { ...flock, fish, ripples: [], nextRipple: 2 }
}

/** Экран повернули или изменили окно: карпы остаются где были и сами возвращаются в пруд. */
export function resizeKoiFlock(flock: KoiFlock, width: number, height: number): void {
  flock.width = width
  flock.height = height
}

/** Сдвигает стаю на dt секунд: плывут, разворачиваются у краёв, расходятся; по воде идут круги. */
export function stepKoiFlock(flock: KoiFlock, dt: number): void {
  const { width: w, height: h, fish, random } = flock
  fish.forEach((koi, i) => {
    koi.turn += (random() - 0.5) * dt * 1.6
    koi.turn *= 0.985
    // За край можно заплыть на полкорпуса, потом поворот к середине.
    const margin = -koi.length * 0.4
    if (koi.x < margin || koi.x > w - margin || koi.y < margin || koi.y > h - margin) {
      let toCenter = Math.atan2(h / 2 - koi.y, w / 2 - koi.x) - koi.angle
      toCenter = Math.atan2(Math.sin(toCenter), Math.cos(toCenter))
      koi.turn += Math.sign(toCenter) * dt * 1.4
    }
    fish.forEach((other, j) => {
      if (i === j) return
      const dx = other.x - koi.x
      const dy = other.y - koi.y
      if (Math.hypot(dx, dy) < koi.length * 0.8) {
        koi.turn -= (Math.sign(Math.sin(Math.atan2(dy, dx) - koi.angle)) || 1) * dt * 1.2
      }
    })
    koi.turn = Math.max(-0.9, Math.min(0.9, koi.turn))
    koi.angle += koi.turn * dt
    koi.x += Math.cos(koi.angle) * koi.speed * dt
    koi.y += Math.sin(koi.angle) * koi.speed * dt
    koi.phase += dt * (2.6 + koi.speed * 0.12)
    const head = koi.trail[0]
    if (Math.hypot(head.x - koi.x, head.y - koi.y) >= 1.5) {
      koi.trail.unshift({ x: koi.x, y: koi.y })
      if (koi.trail.length > TRAIL_LIMIT) koi.trail.length = TRAIL_LIMIT
    }
  })

  flock.nextRipple -= dt
  if (flock.nextRipple <= 0) {
    flock.ripples.push({ x: 30 + random() * Math.max(0, w - 60), y: 80 + random() * Math.max(0, h - 200), age: 0 })
    flock.nextRipple = 4 + random() * 5
  }
  for (const ripple of flock.ripples) ripple.age += dt
  flock.ripples = flock.ripples.filter((ripple) => ripple.age < RIPPLE_LIFE)
}

/** Профиль тела сверху: круглая голова, широкие «плечи», узкий хвостовой стебель. */
function bodyRadius(koi: Koi, t: number): number {
  const shape =
    t < 0.25
      ? 0.66 + 0.34 * Math.sin(((t / 0.25) * Math.PI) / 2)
      : t < 0.45
        ? 1
        : Math.max(0.28, 1 - ((t - 0.45) / 0.55) * 0.78)
  return koi.length * 0.15 * shape
}

/** Позвоночник: точки следа головы на расстоянии t·L плюс волна к хвосту. */
function spine(koi: Koi, segments: number): SpinePoint[] {
  const points: Point[] = []
  const trail = koi.trail
  let walked = 0
  let k = 0
  for (let s = 0; s <= segments; s++) {
    const target = (s / segments) * koi.length
    while (k < trail.length - 1) {
      const segment = Math.hypot(trail[k + 1].x - trail[k].x, trail[k + 1].y - trail[k].y)
      if (walked + segment >= target) break
      walked += segment
      k++
    }
    const a = trail[k]
    const b = trail[Math.min(k + 1, trail.length - 1)]
    const segment = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const u = Math.min(1, (target - walked) / segment)
    points.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u })
  }
  return points.map((point, s) => {
    const t = s / segments
    const next = points[Math.min(segments, s + 1)]
    const previous = points[Math.max(0, s - 1)]
    let tx = previous.x - next.x
    let ty = previous.y - next.y
    const l = Math.hypot(tx, ty) || 1
    tx /= l
    ty /= l
    const nx = -ty
    const ny = tx
    const wave = Math.sin(koi.phase - t * 5.2) * koi.length * 0.055 * Math.pow(t, 1.4)
    return { x: point.x + nx * wave, y: point.y + ny * wave, tx, ty, nx, ny, t, r: bodyRadius(koi, t) }
  })
}

/** Цвет тела в точке: t — по длине от носа, s — поперёк, от −1 до 1, r — радиус тела. */
function bodyCode(koi: Koi, t: number, s: number, r: number): number {
  const L = koi.length
  const px = t * L
  const py = s * r
  const sd = koi.pattern
  if (t > 0.058 && t < 0.098 && Math.abs(s) > 0.5 && Math.abs(s) < 0.8) {
    return t < 0.072 && Math.abs(s) > 0.62 ? KOI_EYE_SHINE : KOI_EYE
  }
  const n1 = noise(px / 15 + sd, py / 13 + sd * 1.7, 1)
  const n2 = noise(px / 6 + sd * 2.3, py / 6 - sd, 2)
  const n3 = noise(px / 4 + sd, py / 4 + sd * 0.5, 3)
  switch (koi.breed.id) {
    case 'kohaku':
      if (t > 0.86 || t < 0.02) return KOI_WHITE
      return n1 + (t < 0.24 ? 0.12 : 0) + (n2 - 0.5) * 0.22 > 0.56 ? KOI_RED : KOI_WHITE
    case 'tancho': {
      const dx = (t - 0.13) * L
      return dx * dx + py * py < (0.082 * L) ** 2 ? KOI_RED : KOI_WHITE
    }
    case 'sanke':
      if (t > 0.27 && t < 0.86 && n3 > 0.76) return KOI_BLACK
      if (t > 0.86 || t < 0.02) return KOI_WHITE
      return n1 + (t < 0.24 ? 0.1 : 0) > 0.58 ? KOI_RED : KOI_WHITE
    case 'showa':
      if (t < 0.05) return KOI_WHITE
      if (n1 > 0.6 && t < 0.86) return KOI_RED
      return n2 + (t < 0.2 ? 0.1 : 0) > 0.63 ? KOI_WHITE : KOI_BLACK
    case 'ogon':
      return KOI_GOLD
  }
}

/** Светотень тела: свет с одной стороны, тень с другой, блик вдоль хребта, жабры и спинной плавник. */
function bodyShade(koi: Koi, p: SpinePoint, s: number, cell: number): number {
  const L = koi.length
  const t = p.t
  const as = Math.abs(s)
  if (as > 0.22 && Math.abs((t - (0.175 + 0.05 * s * s)) * L) < cell * 0.55) return SHADE_LINE
  if (t > 0.33 && t < 0.74 && as * p.r < cell * 0.55) return SHADE_LINE
  const lit = s * (p.nx * -0.6 + p.ny * -0.8)
  if (as > 0.8) return SHADE_DARK
  if ((as < 0.2 && t > 0.1 && t < 0.33) || lit > 0.42) return SHADE_SHINE
  if (koi.breed.sheen && valueHash(Math.floor((t * L) / 4), Math.floor(s * 4), koi.pattern) > 0.86) return SHADE_SHINE
  if (lit < -0.45) return SHADE_DARK
  return 0
}

/** Растр пруда в клетках: код цвета, светотень и кромка тела. */
export interface KoiRaster {
  width: number
  height: number
  code: Uint8Array
  shade: Uint8Array
  edge: Uint8Array
  /** Рабочие буферы: чей карп в клетке и чем он там занят. Между кадрами переиспользуются. */
  bodyFish: Int8Array
  bodyAlong: Float32Array
  bodyAcross: Float32Array
  bodySample: Uint16Array
  finFish: Int8Array
  finCode: Uint8Array
  finShade: Uint8Array
}

function rasterBuffers(width: number, height: number, previous?: KoiRaster): KoiRaster {
  if (previous && previous.width === width && previous.height === height) return previous
  const n = width * height
  return {
    width,
    height,
    code: new Uint8Array(n),
    shade: new Uint8Array(n),
    edge: new Uint8Array(n),
    bodyFish: new Int8Array(n),
    bodyAlong: new Float32Array(n),
    bodyAcross: new Float32Array(n),
    bodySample: new Uint16Array(n),
    finFish: new Int8Array(n),
    finCode: new Uint8Array(n),
    finShade: new Uint8Array(n),
  }
}

/**
 * Растр всех карпов в сетку клеток. Тело — по ближайшей точке позвоночника, поэтому у каждой
 * клетки точные t и s; плавники — веерами с лучами; затем кромка, тени на дне и круги на воде.
 * Буферы прошлого кадра переиспользуются, если размер сетки тот же.
 */
export function rasterizeKoiFlock(flock: KoiFlock, previous?: KoiRaster): KoiRaster {
  const cell = KOI_PIXEL
  const gw = Math.ceil(flock.width / cell)
  const gh = Math.ceil(flock.height / cell)
  const raster = rasterBuffers(gw, gh, previous)
  const { code, shade, edge, bodyFish, bodyAlong, bodyAcross, bodySample, finFish, finCode, finShade } = raster
  const n = gw * gh
  bodyFish.fill(-1)
  finFish.fill(-1)
  code.fill(0)
  shade.fill(0)
  edge.fill(0)
  const spines: SpinePoint[][] = []

  const putFin = (fi: number, x: number, y: number, c: number, sh: number) => {
    const gx = Math.floor(x / cell)
    const gy = Math.floor(y / cell)
    if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) return
    const i = gy * gw + gx
    if (finFish[i] > fi) return
    // луч важнее перепонки, основание плавника — его кончика
    if (
      finFish[i] === fi &&
      ((finShade[i] & FIN_RAY) > (sh & FIN_RAY) ||
        ((finShade[i] & FIN_RAY) === (sh & FIN_RAY) && finFade(finShade[i]) < finFade(sh)))
    ) {
      return
    }
    finFish[i] = fi
    finCode[i] = c
    finShade[i] = sh
  }

  /** Веер плавника: от основания под углами a0 ± spread, длина зависит от угла, семь лучей. */
  const fan = (
    fi: number,
    koi: Koi,
    base: Point,
    a0: number,
    spread: number,
    lengthAt: (q: number, aq: number) => number,
    darkBase: boolean,
  ) => {
    const maxLength = lengthAt(0, 1)
    const steps = Math.max(6, Math.ceil((spread * 2 * maxLength) / (cell * 0.55)))
    for (let k = 0; k <= steps; k++) {
      const q = -1 + (2 * k) / steps
      const a = a0 + q * spread
      const length = lengthAt(q, Math.abs(q))
      const dx = Math.cos(a)
      const dy = Math.sin(a)
      const direction = rayDirection(dx, dy)
      const rayPosition = ((q + 1) / 2) * 6
      const tolerance = (cell * 0.45) / ((2 * spread * maxLength) / 6)
      const ray = Math.abs(rayPosition - Math.round(rayPosition)) < tolerance
      for (let d = 0; d <= length; d += cell * 0.55) {
        const u = d / length
        const fade = Math.min(3, Math.floor(u * 3.6))
        const c = darkBase && u < 0.32 ? KOI_FIN_BASE : koi.breed.fin
        putFin(fi, base.x + dx * d, base.y + dy * d, c, direction | (fade << 2) | (ray ? FIN_RAY : 0))
      }
    }
  }

  flock.fish.forEach((koi, fi) => {
    const segments = Math.ceil(koi.length / (cell * 0.6))
    const sp = spine(koi, segments)
    spines.push(sp)
    const backward = (p: SpinePoint) => Math.atan2(-p.ty, -p.tx)
    const flap = Math.sin(koi.phase * 0.6) * 0.3

    // грудные плавники
    const pectoral = sp[Math.round(segments * 0.27)]
    for (const side of [-1, 1]) {
      const base = { x: pectoral.x + pectoral.nx * pectoral.r * 0.65 * side, y: pectoral.y + pectoral.ny * pectoral.r * 0.65 * side }
      fan(fi, koi, base, backward(pectoral) - side * (0.95 + flap), 0.42, (q) => koi.length * 0.21 * (0.62 + 0.38 * Math.cos(q * 1.2)), koi.breed.finBase)
    }
    // брюшные плавники
    const pelvic = sp[Math.round(segments * 0.55)]
    for (const side of [-1, 1]) {
      const base = { x: pelvic.x + pelvic.nx * pelvic.r * 0.6 * side, y: pelvic.y + pelvic.ny * pelvic.r * 0.6 * side }
      fan(fi, koi, base, backward(pelvic) - side * (0.7 - flap * 0.4), 0.28, (q) => koi.length * 0.1 * (0.7 + 0.3 * Math.cos(q * 1.3)), false)
    }
    // хвост: вилка, края длиннее середины
    const tail = sp[segments - 1]
    const wag = Math.sin(koi.phase - 5.2) * 0.32
    fan(fi, koi, tail, backward(tail) + wag, 0.62, (_, aq) => koi.length * (0.17 + 0.12 * Math.pow(aq, 1.4)), false)
    // усики
    const nose = sp[0]
    for (const side of [-1, 1]) {
      const a = Math.atan2(nose.ty, nose.tx) + side * 0.75
      const direction = rayDirection(Math.cos(a), Math.sin(a)) | FIN_RAY
      for (let d = 0; d <= koi.length * 0.06; d += cell * 0.5) {
        const x = nose.x + nose.nx * nose.r * 0.45 * side + Math.cos(a) * d
        const y = nose.y + nose.ny * nose.r * 0.45 * side + Math.sin(a) * d
        putFin(fi, x, y, koi.breed.fin, direction)
      }
    }
    // тело: каждой клетке — ближайшая вдоль тела точка позвоночника
    for (let k = segments; k >= 0; k--) {
      const p = sp[k]
      const r = p.r
      const x0 = Math.max(0, Math.floor((p.x - r) / cell))
      const x1 = Math.min(gw - 1, Math.floor((p.x + r) / cell))
      const y0 = Math.max(0, Math.floor((p.y - r) / cell))
      const y1 = Math.min(gh - 1, Math.floor((p.y + r) / cell))
      for (let gy = y0; gy <= y1; gy++) {
        for (let gx = x0; gx <= x1; gx++) {
          const dx = (gx + 0.5) * cell - p.x
          const dy = (gy + 0.5) * cell - p.y
          if (dx * dx + dy * dy > r * r) continue
          const i = gy * gw + gx
          const along = Math.abs(dx * p.tx + dy * p.ty)
          if (bodyFish[i] > fi || (bodyFish[i] === fi && bodyAlong[i] <= along)) continue
          bodyFish[i] = fi
          bodyAlong[i] = along
          bodySample[i] = k
          bodyAcross[i] = (dx * p.nx + dy * p.ny) / r
        }
      }
    }
  })

  // сборка: тело и плавники по порядку карпов, цвет считается один раз на клетку
  for (let i = 0; i < n; i++) {
    const bf = bodyFish[i]
    const ff = finFish[i]
    if (bf >= 0 && bf >= ff) {
      const koi = flock.fish[bf]
      const p = spines[bf][bodySample[i]]
      const c = bodyCode(koi, p.t, bodyAcross[i], p.r)
      code[i] = c
      if (isBody(c)) shade[i] = bodyShade(koi, p, bodyAcross[i], cell)
    } else if (ff >= 0) {
      code[i] = finCode[i]
      shade[i] = finShade[i]
    }
  }
  // тёмная кромка по краю тела
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const i = y * gw + x
      const bf = bodyFish[i]
      if (bf < 0 || !isBody(code[i])) continue
      if (
        x === 0 ||
        y === 0 ||
        x === gw - 1 ||
        y === gh - 1 ||
        bodyFish[i - 1] !== bf ||
        bodyFish[i + 1] !== bf ||
        bodyFish[i - gw] !== bf ||
        bodyFish[i + gw] !== bf
      ) {
        edge[i] = 1
      }
    }
  }
  // тень на дне: копия тела, сдвинутая вправо и вниз
  const ox = Math.round(5 / cell)
  const oy = Math.round(8 / cell)
  for (let y = gh - 1; y >= oy; y--) {
    for (let x = gw - 1; x >= ox; x--) {
      const i = y * gw + x
      if (!code[i] && bodyFish[i - oy * gw - ox] >= 0) code[i] = KOI_SHADOW
    }
  }
  // круги на воде
  for (const ripple of flock.ripples) {
    if (ripple.age > 2.7) continue
    const radius = 6 + ripple.age * 16
    for (let a = 0; a < Math.PI * 2; a += cell / radius / 1.3) {
      const gx = Math.floor((ripple.x + Math.cos(a) * radius) / cell)
      const gy = Math.floor((ripple.y + Math.sin(a) * radius * 0.55) / cell)
      if (gx >= 0 && gy >= 0 && gx < gw && gy < gh && !code[gy * gw + gx]) code[gy * gw + gx] = KOI_RIPPLE
    }
  }
  return raster
}

export type Rgba = readonly [number, number, number, number]

/** Цвета пруда для одной темы: тона клетки по коду и непрозрачность тела. */
export interface KoiPalette {
  /** Непрозрачность тела (0–1); плавники, глаза и круги считаются от неё. */
  alpha: number
  /** По коду: [обычный, блик, тень, линия], кромка тела и луч плавника. */
  tones: { shades: readonly Rgba[]; edge: Rgba; ray: Rgba }[]
}

/** Плавник к краю прозрачнее. */
const finAlpha = (shade: number, alpha: number) => alpha * (0.92 - finFade(shade) * 0.17)

/** Переводит растр в RGBA: pixels — данные ImageData размером с сетку растра. */
export function paintKoiRaster(raster: KoiRaster, palette: KoiPalette, pixels: Uint8ClampedArray): void {
  const { code, shade, edge } = raster
  const { alpha, tones } = palette
  pixels.fill(0)
  for (let i = 0; i < code.length; i++) {
    const c = code[i]
    if (!c) continue
    const tone = tones[c]
    let rgb: Rgba
    let a = alpha
    if (isBody(c)) rgb = edge[i] ? tone.edge : tone.shades[shade[i]]
    else if (isFin(c)) {
      rgb = shade[i] & FIN_RAY ? tone.ray : tone.shades[0]
      a = finAlpha(shade[i], alpha)
    } else if (c === KOI_SHADOW) {
      rgb = tone.shades[0]
      a = rgb[3] / 255
    } else if (c === KOI_RIPPLE) {
      rgb = tone.shades[0]
      a = alpha * 0.7
    } else {
      rgb = tone.shades[0]
      a = Math.min(1, alpha * 1.3)
    }
    const o = i * 4
    pixels[o] = rgb[0]
    pixels[o + 1] = rgb[1]
    pixels[o + 2] = rgb[2]
    pixels[o + 3] = Math.round(a * 255)
  }
}
