/* Заряд на исходе или энергосбережение — пруда нет, сам выбор фона не меняется.
   Заряд сообщает только Chrome (getBattery). Энергосбережение iPhone режет кадры браузера
   до 30 в секунду, поэтому второй признак — кадры долго приходят реже раза в 26 мс. */

const LOW_BATTERY_LEVEL = 0.2
/** Медиана промежутка между кадрами браузера, с которой устройство считается экономящим. */
const POWER_SAVING_FRAME_MS = 26
const SAMPLE_FRAMES = 30
/** Первое измерение — когда приложение уже загрузилось, дальше раз в полминуты. */
const FIRST_SAMPLE_MS = 3000
const SAMPLE_EVERY_MS = 30000

interface BatteryState {
  level: number
  charging: boolean
}

interface Battery extends BatteryState {
  addEventListener: (type: string, listener: () => void) => void
  removeEventListener: (type: string, listener: () => void) => void
}

export const isBatteryLow = ({ level, charging }: BatteryState) => !charging && level <= LOW_BATTERY_LEVEL

/** Медиана: пара долгих кадров при загрузке её не сдвигает. */
export function isFrameRateThrottled(gapsMs: readonly number[]): boolean {
  if (gapsMs.length === 0) return false
  const sorted = [...gapsMs].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)] >= POWER_SAVING_FRAME_MS
}

/** onChange(true) — карпам пора уйти. Замер кадров идёт и тогда, когда пруда нет. */
export function watchLowPower(onChange: (low: boolean) => void): () => void {
  let lowBattery = false
  let throttled = false
  let reported = false
  let stopped = false
  const report = () => {
    const low = lowBattery || throttled
    if (low === reported) return
    reported = low
    onChange(low)
  }

  let battery: Battery | undefined
  const readBattery = () => {
    lowBattery = battery ? isBatteryLow(battery) : false
    report()
  }
  const nav = navigator as Navigator & { getBattery?: () => Promise<Battery> }
  nav
    .getBattery?.()
    .then((found) => {
      if (stopped) return
      battery = found
      battery.addEventListener('levelchange', readBattery)
      battery.addEventListener('chargingchange', readBattery)
      readBattery()
    })
    .catch(() => {})

  let timer = 0
  let frame = 0
  const sample = () => {
    const gaps: number[] = []
    let last = 0
    const measure = (now: number) => {
      if (last) gaps.push(now - last)
      last = now
      if (gaps.length < SAMPLE_FRAMES) {
        frame = requestAnimationFrame(measure)
        return
      }
      frame = 0
      throttled = isFrameRateThrottled(gaps)
      report()
      timer = window.setTimeout(sample, SAMPLE_EVERY_MS)
    }
    frame = requestAnimationFrame(measure)
  }
  timer = window.setTimeout(sample, FIRST_SAMPLE_MS)

  return () => {
    stopped = true
    window.clearTimeout(timer)
    if (frame) cancelAnimationFrame(frame)
    battery?.removeEventListener('levelchange', readBattery)
    battery?.removeEventListener('chargingchange', readBattery)
  }
}
