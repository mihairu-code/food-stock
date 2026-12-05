import { useEffect, useState } from 'react'
import { HOUR_MS } from '../time'

/**
 * Вкладки не размонтируются, а приложение бывает открыто днями: время, взятое один раз,
 * замерло бы. Сроки — дни и недели, поэтому хватает обновления раз в час и при возврате на экран.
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
