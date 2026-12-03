import { useEffect, useState } from 'react'
import { HOUR_MS } from '../time'

/**
 * Время для сроков советов. Вкладки «Дом» и «Покупки» не размонтируются, а приложение
 * бывает открыто днями: время, взятое один раз, замерло бы, и сроки «2 дня», «3-й день»,
 * «21 день» считались бы от запуска. Сроки — дни и недели, поэтому часам хватает обновляться
 * раз в час и когда приложение снова на экране; каждое обновление перерисовывает экран,
 * и условия окон пересчитываются.
 */
export function useCoachClock(): number {
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    const tick = () => setNow(Date.now())
    const timer = window.setInterval(tick, HOUR_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  return now
}
