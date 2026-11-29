import { useEffect, useState } from 'react'
import { isStandalone } from '../device'
import { watchLowPower } from './lowPower'

/**
 * Заряд на исходе или энергосбережение — только в установленном приложении: его держат
 * открытым дольше, чем вкладку. watching — следить ли вообще (выбраны карпы).
 */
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
