/** Вырез шире элемента на столько с каждой стороны. */
export const SPOT_PAD = 6
/** Под стрелку. */
const GAP = 12
const EDGE = 12
const ARROW_INSET = 20

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

export interface CoachPlacementInput {
  target: Box
  viewport: { width: number; height: number }
  /** Уже измеренный при нужной ширине. */
  bubble: { width: number; height: number }
  /** Шапка, панель вкладок и вырезы экрана: туда пузырь не встаёт. */
  reserved: { top: number; bottom: number }
}

/** dock — карточка внизу, когда ни под вырезом, ни над ним пузырь не помещается. */
export type CoachSide = 'below' | 'above' | 'dock'

export interface CoachPlacement {
  spot: Box
  side: CoachSide
  left: number
  top: number
  /** От левого края пузыря; у карточки внизу стрелки нет. */
  arrow: number | null
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max))

/** Чистая функция: размеры меряет вызывающий. */
export function placeCoach({ target, viewport, bubble, reserved }: CoachPlacementInput): CoachPlacement {
  const spot = {
    left: target.left - SPOT_PAD,
    top: target.top - SPOT_PAD,
    width: target.width + SPOT_PAD * 2,
    height: target.height + SPOT_PAD * 2,
  }
  const spotBottom = spot.top + spot.height
  const floor = viewport.height - reserved.bottom

  let side: CoachSide
  let top: number
  if (spotBottom + GAP + bubble.height <= floor) {
    side = 'below'
    top = spotBottom + GAP
  } else if (spot.top - GAP - bubble.height >= reserved.top) {
    side = 'above'
    top = spot.top - GAP - bubble.height
  } else {
    side = 'dock'
    top = Math.max(reserved.top, floor - EDGE - bubble.height)
  }

  const center = spot.left + spot.width / 2
  const left = clamp(center - bubble.width / 2, EDGE, viewport.width - EDGE - bubble.width)
  const arrow = side === 'dock' ? null : clamp(center - left, ARROW_INSET, bubble.width - ARROW_INSET)
  return { spot, side, left, top, arrow }
}
