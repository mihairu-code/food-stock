import { useAppearance } from '@/shared/lib/appearance'
import { readKoiSeed } from '@/shared/lib/pond/koiSeed'
import { runKoiPond } from '@/shared/lib/pond/runKoiPond'
import { usePondReady } from '@/shared/lib/pond/pondHold'
import { useLowPower } from '@/shared/lib/pond/useLowPower'

/* Ссылка постоянная: React 19 вызывает возвращённую остановку, когда холст убирают, и не перезапускает пруд при перерисовке. */
const startPond = (canvas: HTMLCanvasElement | null) => (canvas ? runKoiPond(canvas, readKoiSeed()) : undefined)

/**
 * Пруд с карпами позади приложения. Холста нет при другом фоне, при низком заряде
 * в установленном приложении и пока идёт загрузка (pondHold). Зерно стаи хранится на устройстве.
 */
export function KoiPond() {
  const { background } = useAppearance()
  const lowPower = useLowPower(background === 'koi')
  const loaded = usePondReady()
  if (background !== 'koi' || lowPower || !loaded) return null
  return <canvas ref={startPond} className="koi-pond" aria-hidden="true" />
}
