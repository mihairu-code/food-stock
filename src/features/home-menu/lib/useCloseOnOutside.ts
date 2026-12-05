import { useEffect, useEffectEvent, type RefObject } from 'react'
import { isDragActive } from '@/shared/lib/drag/dragState'

/** Дальше — уже свайп или прокрутка, а не нажатие. */
const MOVE_PX = 10

/**
 * Закрывает открытое меню, когда человек занят остальным экраном: прокрутка, движение пальцем
 * или колесом мимо меню, Escape (с возвратом фокуса на аватарку). Пока дом в руке, не закрывает
 * ничем; пока пишут в поле меню — не закрывает и прокрутка (её делает браузер ради клавиатуры).
 */
export function useCloseOnOutside(
  open: boolean,
  root: RefObject<HTMLElement | null>,
  close: () => void,
  onEscape: () => void,
): void {
  const closeMenu = useEffectEvent(close)
  const escape = useEffectEvent(() => {
    close()
    onEscape()
  })

  useEffect(() => {
    if (!open) return
    const inside = (target: EventTarget | null) =>
      target instanceof Node && root.current !== null && root.current.contains(target) &&
      !(target instanceof Element && target.closest('.home-menu-backdrop'))
    let start: { x: number; y: number } | null = null

    const busy = () => isDragActive()
    const typingInside = () => inside(document.activeElement)

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy()) escape()
    }
    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0]
      start = touch && !inside(event.target) ? { x: touch.clientX, y: touch.clientY } : null
    }
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (!start || !touch || busy()) return
      if (Math.abs(touch.clientX - start.x) > MOVE_PX || Math.abs(touch.clientY - start.y) > MOVE_PX) {
        closeMenu()
      }
    }
    const onWheel = (event: WheelEvent) => {
      if (!inside(event.target) && !busy()) closeMenu()
    }
    const onScroll = () => {
      if (!busy() && !typingInside()) closeMenu()
    }

    document.addEventListener('keydown', onKey)
    document.addEventListener('touchstart', onTouchStart, { passive: true })
    document.addEventListener('touchmove', onTouchMove, { passive: true })
    document.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('touchstart', onTouchStart)
      document.removeEventListener('touchmove', onTouchMove)
      document.removeEventListener('wheel', onWheel)
      window.removeEventListener('scroll', onScroll)
    }
  }, [open, root])
}
