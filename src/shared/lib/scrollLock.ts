let locks = 0
let lockedTop = 0

/**
 * Телефон, поднимая клавиатуру, прокручивает страницу, и после шторки список оказывался не там.
 * Заморозки вкладываются (шторка и окно подсказки): закрепляет первая, отпускает последняя.
 */
export function lockPageScroll(): () => void {
  const { style } = document.body
  if (locks++ === 0) {
    lockedTop = window.scrollY
    style.position = 'fixed'
    style.top = `${-lockedTop}px`
    style.left = '0'
    style.right = '0'
  }

  let released = false
  return () => {
    if (released) return
    released = true
    if (--locks > 0) return
    style.position = ''
    style.top = ''
    style.left = ''
    style.right = ''
    window.scrollTo(0, lockedTop)
  }
}

/** Пока страница заморожена, новое место запоминается и применяется при разморозке. */
export function scrollPageTo(top: number): void {
  if (locks === 0) {
    window.scrollTo(0, top)
    return
  }
  lockedTop = top
  document.body.style.top = `${-top}px`
}
