/**
 * Следит за экранной клавиатурой и пишет, сколько места снизу закрыто и сколько видно: шторка
 * по этим числам встаёт ровно над клавиатурой. Подробности — docs/ru/ios-notes.md.
 *
 * 1. iPhone, открывая клавиатуру, ещё и сдвигает экран вверх. Считать можно только от того,
 *    что телефон сообщает сейчас (сдвиг и видимая высота), а не от запомненной высоты.
 * 2. Экран может сдвинуться ещё раз после последнего события, поэтому, пока человек печатает,
 *    размеры перемеряются по таймеру.
 * 3. Высоту экрана даёт невидимая мерка — её высота, а не низ: в приложении с экрана «Домой»
 *    iPhone отдаёт координаты уже за вычетом сдвига.
 * 4. Когда шторка встала, её низ проверяется, и промах добавляется к подъёму. Так же
 *    проверяется элемент с data-keyboard-anchor (поле поиска).
 * 5. С VirtualKeyboard API (Chromium на Android) клавиатура ложится поверх, высоту браузер
 *    сообщает сам — таймер не нужен. Поверх — только для полей в шторке и в
 *    data-keyboard-overlay; поле прямо на странице браузер по-прежнему двигает сам.
 */

/** Меньше этого от высоты экрана отнимают панели браузера, а не клавиатура. */
const MIN_KEYBOARD = 120
/** Сколько после смены фокуса клавиатура ещё двигается. */
const SETTLE_MS = 1200
const STEP_MS = 80
/** Промах меньше этого — погрешность округления, а не ошибка положения. */
const MISS_TOLERANCE = 2
/** На записи шторка промахивалась на 141 pt. */
const MAX_CORRECTION = 200

export interface ViewportReading {
  /** Высота экрана, к низу которого прижата шторка. */
  layout: number
  height: number
  offsetTop: number
}

export interface SheetPlacement {
  inset: number
  visible: number
  /** Форме нужно ужаться, чтобы поместиться целиком. */
  keyboard: boolean
}

/** Клавиатура определяется по видимой высоте, а не по отступу снизу: при сдвинутом экране он мал. */
export function sheetPlacement({ layout, height, offsetTop }: ViewportReading): SheetPlacement {
  return {
    inset: Math.max(0, Math.round(layout - (offsetTop + height))),
    visible: Math.round(height),
    keyboard: layout - height >= MIN_KEYBOARD,
  }
}

/** Клавиатура поверх: экран не сдвигается и не ужимается, она просто закрывает его низ. */
export function overlayReading(layout: number, keyboardHeight: number): ViewportReading {
  return { layout, height: layout - Math.max(0, Math.min(layout, keyboardHeight)), offsetTop: 0 }
}

/** Пока нет в типах TypeScript. */
interface VirtualKeyboard extends EventTarget {
  overlaysContent: boolean
  readonly boundingRect: DOMRect
}

const virtualKeyboard = (): VirtualKeyboard | undefined =>
  (navigator as Navigator & { virtualKeyboard?: VirtualKeyboard }).virtualKeyboard

/** Тогда экран не сдвигается, и ставить фокус вручную незачем. */
export const keyboardCanOverlay = (): boolean => virtualKeyboard() !== undefined

/** Поле в шторке или в элементе с data-keyboard-overlay (поле поиска). */
const placedHere = (element: EventTarget | null) =>
  element instanceof Element && element.closest('dialog.sheet, [data-keyboard-overlay]') !== null

const opensKeyboard = (element: Element | null) =>
  element instanceof HTMLElement &&
  !element.matches('[readonly]') &&
  (element.matches('textarea') ||
    (element instanceof HTMLInputElement && !['checkbox', 'radio', 'button', 'submit'].includes(element.type)))

/** Промах низа шторки мимо низа видимой части; поправки копятся, пока клавиатура открыта. */
export function nextCorrection(correction: number, miss: number, keyboard: boolean): number {
  if (!keyboard) return 0
  if (Math.abs(miss) <= MISS_TOLERANCE) return correction
  // Если шторка не двигается от поправки, промах повторялся бы, и она уехала бы за верхний край.
  return Math.max(-MAX_CORRECTION, Math.min(MAX_CORRECTION, correction + miss))
}

/** `frameTop` — верх мерки: в приложении с экрана «Домой» он уезжает вместе со сдвигом. */
export function anchorMiss(anchorBottom: number, frameTop: number, { height, offsetTop }: ViewportReading): number {
  return anchorBottom - (frameTop + offsetTop + height)
}

/** Шторка важнее поиска: она открывается поверх него, и подъём должен подходить ей. */
const keyboardAnchor = () =>
  document.querySelector<HTMLElement>('dialog.sheet[open]') ??
  document.querySelector<HTMLElement>('[data-keyboard-anchor]')

/** Только у неподвижного элемента низ что-то значит. */
const standsStill = (anchor: HTMLElement) =>
  !anchor.dataset.pulling &&
  !anchor.style.transform &&
  (typeof anchor.getAnimations !== 'function' || anchor.getAnimations().length === 0)

export function trackKeyboard(): void {
  const viewport = window.visualViewport
  if (!viewport) return
  const root = document.documentElement

  // Включается при фокусе в поле, пока клавиатура ещё не выехала (п. 5).
  const overlay = virtualKeyboard()

  const probe = document.createElement('div')
  probe.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none'
  document.body.append(probe)

  // Без сенсорного экрана клавиатуры нет, и таймер не нужен: хватает resize и scroll.
  const touchScreen = window.matchMedia('(any-pointer: coarse)')

  let applied = ''
  let settleUntil = 0
  let timer = 0
  let correction = 0
  /** Подъём по числам телефона в прошлый раз и элемент, к которому относится поправка. */
  let lastInset = -1
  let lastAnchor: Element | null = null

  function update() {
    const frame = probe.getBoundingClientRect()
    const reading = overlay?.overlaysContent
      ? overlayReading(frame.height, overlay.boundingRect.height)
      : { layout: frame.height, height: viewport!.height, offsetTop: viewport!.offsetTop }
    const { inset, visible, keyboard } = sheetPlacement(reading)
    const anchor = keyboardAnchor()
    if (anchor !== lastAnchor) correction = 0
    // Промах считается, только если числа телефона не менялись: иначе элемент стоит по старым.
    let miss = 0
    if (anchor && keyboard && inset === lastInset && standsStill(anchor)) {
      miss = anchorMiss(anchor.getBoundingClientRect().bottom, frame.top, reading)
    }
    correction = nextCorrection(correction, miss, keyboard)
    lastInset = inset
    lastAnchor = anchor
    const lift = Math.max(0, Math.round(inset + correction))

    // Стили трогаем, только когда числа изменились: перемеряем часто, а меняются они редко.
    const next = `${lift}|${visible}|${keyboard}`
    if (next === applied) return
    applied = next
    root.style.setProperty('--keyboard-inset', `${lift}px`)
    root.style.setProperty('--visible-height', `${visible}px`)
    root.toggleAttribute('data-keyboard', keyboard)
  }

  /** Перемеряет, пока человек печатает и ещё немного после; с geometrychange таймер не нужен. */
  function watch() {
    update()
    if (timer || overlay?.overlaysContent || !touchScreen.matches) return
    timer = window.setInterval(() => {
      update()
      if (!opensKeyboard(document.activeElement) && performance.now() >= settleUntil) {
        window.clearInterval(timer)
        timer = 0
      }
    }, STEP_MS)
  }

  function onFocusChange(event: FocusEvent) {
    if (overlay && event.type === 'focusin' && opensKeyboard(event.target as Element)) {
      overlay.overlaysContent = placedHere(event.target)
    }
    settleUntil = performance.now() + SETTLE_MS
    watch()
  }

  overlay?.addEventListener('geometrychange', update)
  viewport.addEventListener('resize', update)
  viewport.addEventListener('scroll', update)
  document.addEventListener('focusin', onFocusChange)
  document.addEventListener('focusout', onFocusChange)
  update()
}
