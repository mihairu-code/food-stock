import { KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'

/** Мышь в списке: тянуть сразу, но только по вертикали — горизонтальное движение остаётся свайпу удаления. */
const MOUSE_VERTICAL = { activationConstraint: { distance: { y: 6 }, tolerance: { x: 10 } } }
/** Мышь в ряду кружков (меню домов): свайпа там нет, тянуть можно в любую сторону. */
const MOUSE_ANY = { activationConstraint: { distance: 6 } }
/** Палец: удержать — иначе это прокрутка страницы или свайп. */
const TOUCH = { activationConstraint: { delay: 250, tolerance: 8 } }
const KEYBOARD = { coordinateGetter: sortableKeyboardCoordinates }

export interface DragSensorOptions {
  /** В какую сторону мышь начинает перетаскивание: в списках — по вертикали. */
  mouse?: 'vertical' | 'any'
  /** С клавиатуры (пробел, стрелки, пробел); там, где есть другой путь, — без неё. */
  keyboard?: boolean
}

/** Чем в приложении начинают перетаскивание: мышью, пальцем и с клавиатуры. */
export function useDragSensors({ mouse = 'vertical', keyboard = true }: DragSensorOptions = {}) {
  const keyboardSensor = useSensor(KeyboardSensor, KEYBOARD)
  return useSensors(
    useSensor(MouseSensor, mouse === 'any' ? MOUSE_ANY : MOUSE_VERTICAL),
    useSensor(TouchSensor, TOUCH),
    keyboard ? keyboardSensor : null,
  )
}
