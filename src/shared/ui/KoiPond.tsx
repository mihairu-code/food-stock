import { useAppearance } from '@/shared/lib/appearance'
import { readKoiSeed } from '@/shared/lib/pond/koiSeed'
import { runKoiPond } from '@/shared/lib/pond/runKoiPond'
import { usePondReady } from '@/shared/lib/pond/pondHold'
import { useLowPower } from '@/shared/lib/pond/useLowPower'

/* Ссылка на холст одна на всё время работы: React 19 вызывает возвращённую остановку,
   когда холст убирают, и не перезапускает пруд при каждой перерисовке. null React
   передаёт, только если остановки не получил. */
const startPond = (canvas: HTMLCanvasElement | null) => (canvas ? runKoiPond(canvas, readKoiSeed()) : undefined)

/**
 * Пруд с карпами позади всего приложения: один холст, закреплённый на экране, как точки
 * фона. Касаниям, прокрутке и скринридеру он не мешает. При другом фоне холста нет и кадры
 * не считаются; возврат к карпам запускает ту же стаю — зерно хранится на устройстве.
 * В установленном приложении при низком заряде и энергосбережении пруд тоже уходит —
 * фон однотонный, пока заряд не вернётся. Пока идёт загрузка (заставка на экране), пруда
 * ещё нет: карпы проявляются, когда приложение загрузилось (pondHold).
 */
export function KoiPond() {
  const { background } = useAppearance()
  const lowPower = useLowPower(background === 'koi')
  const loaded = usePondReady()
  if (background !== 'koi' || lowPower || !loaded) return null
  return <canvas ref={startPond} className="koi-pond" aria-hidden="true" />
}
