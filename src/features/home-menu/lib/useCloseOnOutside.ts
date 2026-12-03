import { useEffect, useEffectEvent, type RefObject } from 'react'
import { isDragActive } from '@/shared/lib/drag/dragState'

/** Палец сдвинулся больше этого — это уже свайп или прокрутка, а не нажатие. */
const MOVE_PX = 10

/**
 * Пока меню открыто, закрывает его, когда человек занят остальным экраном: прокрутил
 * страницу, повёл пальцем или колесом мыши мимо меню. Нажатие мимо меню ловит подложка,
 * Escape закрывает и возвращает фокус на аватарку (`onEscape`). Пока дом в руке, меню
 * не закрывается ничем: Escape тогда отменяет перетаскивание. Пока человек пишет в поле
 * меню, его не закрывает и прокрутка — её делает сам браузер, показывая клавиатуру.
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
