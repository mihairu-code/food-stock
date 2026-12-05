import { KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'

/** Мышь в списке — только по вертикали: горизонталь остаётся свайпу. */
const MOUSE_VERTICAL = { activationConstraint: { distance: { y: 6 }, tolerance: { x: 10 } } }
/** Меню домов: свайпа там нет. */
const MOUSE_ANY = { activationConstraint: { distance: 6 } }
/** Палец — удержанием, иначе это прокрутка или свайп. */
const TOUCH = { activationConstraint: { delay: 250, tolerance: 8 } }
const KEYBOARD = { coordinateGetter: sortableKeyboardCoordinates }

export interface DragSensorOptions {
  mouse?: 'vertical' | 'any'
  /** Там, где есть другой путь, — без клавиатуры. */
  keyboard?: boolean
}

export function useDragSensors({ mouse = 'vertical', keyboard = true }: DragSensorOptions = {}) {
  const keyboardSensor = useSensor(KeyboardSensor, KEYBOARD)
  return useSensors(
    useSensor(MouseSensor, mouse === 'any' ? MOUSE_ANY : MOUSE_VERTICAL),
    useSensor(TouchSensor, TOUCH),
    keyboard ? keyboardSensor : null,
  )
}
