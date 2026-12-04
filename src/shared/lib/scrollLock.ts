/** Сколько заморозок действует сейчас и где стояла страница перед первой из них. */
let locks = 0
let lockedTop = 0

/**
 * Замораживает страницу на месте, пока открыта шторка. Телефон, поднимая клавиатуру,
 * прокручивает страницу, чтобы показать поле ввода, — и после закрытия шторки список
 * оказывался не там, где его оставили. Закреплённую страницу прокрутить нельзя,
 * а при разблокировке она возвращается ровно в прежнее положение.
 *
 * Заморозки вкладываются (шторка и окно подсказки): закрепляет первая, отпускает
 * последняя. Повторный вызов одной и той же разморозки ничего не делает.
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

/**
 * Ставит страницу на место. Пока она заморожена, прокрутка не сработает, а разморозка
 * вернула бы прежнее место. Поэтому новое место запоминается, и при разморозке страница
 * встанет туда (так шторка, закрытая сменой дома, не возвращает список прежнего дома).
 */
export function scrollPageTo(top: number): void {
  if (locks === 0) {
    window.scrollTo(0, top)
    return
  }
  lockedTop = top
  document.body.style.top = `${-top}px`
}
