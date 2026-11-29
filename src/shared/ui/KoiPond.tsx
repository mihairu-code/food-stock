import { useAppearance } from '@/shared/lib/appearance'
import { readKoiSeed } from '@/shared/lib/pond/koiSeed'
import { runKoiPond } from '@/shared/lib/pond/runKoiPond'

/* Ссылка на холст одна на всё время работы: React 19 вызывает возвращённую остановку,
   когда холст убирают, и не перезапускает пруд при каждой перерисовке. */
const startPond = (canvas: HTMLCanvasElement) => runKoiPond(canvas, readKoiSeed())

/**
 * Пруд с карпами позади всего приложения: один холст, закреплённый на экране, как точки
 * фона. Касаниям, прокрутке и скринридеру он не мешает. При другом фоне холста нет и кадры
 * не считаются; возврат к карпам запускает ту же стаю — зерно хранится на устройстве.
 */
export function KoiPond() {
  const { background } = useAppearance()
  if (background !== 'koi') return null
  return <canvas ref={startPond} className="koi-pond" aria-hidden="true" />
}
