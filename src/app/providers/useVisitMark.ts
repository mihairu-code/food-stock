import { useEffect } from 'react'
import { backend } from '@/shared/api'
import { readStored, writeStored } from '@/shared/lib/storage'

const MARKED_KEY = 'home-stock:visit-marked'

const today = () => new Date().toLocaleDateString('sv')

/**
 * Не чаще раза в сутки. Анонимных, кто не заходил больше года, база удаляет. Приложение
 * неделями не закрывают, поэтому отметка ставится и при возвращении к нему.
 */
export function useVisitMark(userId: string): void {
  useEffect(() => {
    function markVisit() {
      if (document.visibilityState !== 'visible') return
      const mark = `${userId}|${today()}`
      // Без хранилища отметка уходит при каждом открытии — не страшно.
      if (readStored(MARKED_KEY) === mark) return
      // Отметка ставится сразу: второй вызов не отправит второй запрос.
      writeStored(MARKED_KEY, mark)
      // Не вышло — попробуем при следующем открытии.
      backend.markVisit().catch(() => writeStored(MARKED_KEY, null))
    }

    markVisit()
    document.addEventListener('visibilitychange', markVisit)
    return () => document.removeEventListener('visibilitychange', markVisit)
  }, [userId])
}
