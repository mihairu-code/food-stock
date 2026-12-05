import type { DragEndEvent, DragMoveEvent, DragStartEvent } from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import { getEventCoordinates } from '@dnd-kit/utilities'
import { useRef, useState, type RefObject } from 'react'
import { useReorderHouseholds } from '@/entities/household'
import { membersQuery, queryClient } from '@/shared/api'
import { useDragDraft } from '@/shared/lib/drag/useDragDraft'
import { haptic } from '@/shared/lib/haptics'
import { withOthersInOrder } from '../lib/withOthersInOrder'

/** trash — над аватаркой, ставшей корзиной. */
type HomeDragZone = 'row' | 'trash' | 'away'

/** Корзина ловит чуть шире аватарки, px: в 44 px пальцем попасть трудно. */
const TRASH_REACH = 12
/** Ряд кружков по высоте — с запасом в долю кружка выше и ниже. */
const ROW_REACH = 0.8
/** Столько мс после броска нажатие на кружок считается концом жеста, а не выбором дома. */
const DROP_CLICK_MS = 400

interface HomeMenuDragInput {
  /** Новый массив — только когда изменились данные. */
  others: readonly string[]
  /** Вместе с открытым. */
  all: readonly string[]
  avatar: RefObject<HTMLElement | null>
  /** По первому кружку меряется шаг. */
  list: RefObject<HTMLElement | null>
  onTrash: (householdId: string) => void
}

/**
 * Места считаются по координатам пальца, а не по столкновениям: кружки сами переезжают, и цель
 * под пальцем не дрожит. Отпустили в ряду — порядок сохраняется, в корзине — решает `onTrash`.
 */
export function useHomeMenuDrag({ others, all, avatar, list, onTrash }: HomeMenuDragInput) {
  const saved = others
  const drag = useDragDraft<readonly string[], string>(saved, { mouse: 'any', keyboard: false })
  const { mutate: reorder } = useReorderHouseholds()
  const [zone, setZone] = useState<HomeDragZone>('row')
  // Обработчики жеста читают последнее значение, а не значение с отрисовки.
  const zoneRef = useRef<HomeDragZone>('row')
  const orderRef = useRef<readonly string[]>(saved)
  const geometry = useRef<{ trash: DOMRect; step: number } | null>(null)
  const droppedAt = useRef(0)

  const order = drag.draft ?? saved
  const lifted = drag.active !== null && zone !== 'row'

  function changeZone(next: HomeDragZone) {
    if (zoneRef.current === next) return
    zoneRef.current = next
    setZone(next)
    if (next === 'trash') haptic('arm')
  }

  function onDragStart({ active }: DragStartEvent) {
    const id = String(active.id)
    drag.startDrag(id)
    orderRef.current = saved
    changeZone('row')
    const trash = avatar.current?.getBoundingClientRect()
    const first = list.current?.querySelector('[data-slot="0"]')?.getBoundingClientRect()
    geometry.current = trash && first ? { trash, step: trash.left - first.left } : null
    // Что откроет корзина, зависит от числа участников: запрашиваем их заранее.
    void queryClient.prefetchQuery(membersQuery(id))
  }

  function onDragMove({ active, delta, activatorEvent }: DragMoveEvent) {
    const start = getEventCoordinates(activatorEvent)
    const box = geometry.current
    if (!start || !box) return
    const x = start.x + delta.x
    const y = start.y + delta.y
    const { trash, step } = box
    const overTrash =
      x >= trash.left - TRASH_REACH && x <= trash.right + TRASH_REACH &&
      y >= trash.top - TRASH_REACH && y <= trash.bottom + TRASH_REACH
    const inRow = !overTrash && x < trash.left && Math.abs(y - (trash.top + trash.height / 2)) <= trash.height * ROW_REACH
    changeZone(overTrash ? 'trash' : inRow ? 'row' : 'away')
    if (!inRow || step <= 0) return

    const current = orderRef.current
    const slot = Math.min(Math.max(Math.round((trash.left + trash.width / 2 - x) / step) - 1, 0), current.length - 1)
    const from = current.indexOf(String(active.id))
    if (from < 0 || from === slot) return
    const next = arrayMove([...current], from, slot)
    orderRef.current = next
    drag.setDraft(next)
    haptic('move')
  }

  function onDragEnd({ active }: DragEndEvent) {
    drag.finishDrag()
    droppedAt.current = performance.now()
    const where = zoneRef.current
    changeZone('row')
    const next = orderRef.current
    if (where !== 'row' || next.every((id, index) => id === saved[index])) {
      drag.discardDraft()
      if (where === 'trash') onTrash(String(active.id))
      return
    }
    drag.keepDraftUntilSaved(next)
    reorder(withOthersInOrder(all, next))
  }

  function onDragCancel() {
    drag.cancelDrag()
    changeZone('row')
  }

  return {
    sensors: drag.sensors,
    handlers: { onDragStart, onDragMove, onDragEnd, onDragCancel },
    /** null — жеста нет. */
    active: drag.active,
    zone: drag.active ? zone : null,
    order,
    /** От аватарки. Унесённый из ряда дом места не занимает и стоит невидимым там, откуда его взяли. */
    slotOf(id: string): number {
      if (!lifted || id === drag.active) return order.indexOf(id)
      return order.filter((other) => other !== drag.active).indexOf(id)
    },
    justDropped: () => performance.now() - droppedAt.current < DROP_CLICK_MS,
  }
}
