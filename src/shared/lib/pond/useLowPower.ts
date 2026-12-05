import { useEffect, useState } from 'react'
import { isStandalone } from '../device'
import { watchLowPower } from './lowPower'

/** Только в установленном приложении: его держат открытым дольше вкладки. */
export function useLowPower(watching: boolean): boolean {
  const [low, setLow] = useState(false)
  useEffect(() => {
    if (!watching || !isStandalone()) return
    const stop = watchLowPower(setLow)
    return () => {
      stop()
      // Следующее наблюдение начинает с чистого листа и само сообщит, если заряд низкий.
      setLow(false)
    }
  }, [watching])
  return watching && low
}
