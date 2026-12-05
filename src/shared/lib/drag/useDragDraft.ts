import type { DragOverEvent } from '@dnd-kit/core'
import { useState } from 'react'
import { haptic } from '@/shared/lib/haptics'
import { setDragActive } from './dragState'
import { useDragSensors, type DragSensorOptions } from './useDragSensors'

/**
 * Черновик расположения на время перетаскивания. После отпускания он остаётся на экране, пока
 * не придут обновлённые данные, — строка не возвращается на старое место ни на кадр.
 * Новое значение `saved` (по ссылке) означает, что данные обновились.
 */
export function useDragDraft<Layout, Active>(saved: Layout, sensorOptions?: DragSensorOptions) {
  const [draft, setDraft] = useState<Layout | null>(null)
  const [active, setActive] = useState<Active | null>(null)
  const [dropped, setDropped] = useState<Layout | null>(null)
  const sensors = useDragSensors(sensorOptions)

  // Сбрасывать черновик раньше нельзя: до этого момента в `saved` ещё старый порядок.
  if (draft && !active && dropped && saved !== dropped) {
    setDraft(null)
    setDropped(null)
  }

  function endDragGesture() {
    setDragActive(false)
    setActive(null)
  }

  function discardDraft() {
    setDraft(null)
    setDropped(null)
  }

  return {
    sensors,
    /** null — на экране данные. */
    draft,
    setDraft,
    active,

    startDrag(next: Active) {
      setDragActive(true)
      setDropped(null)
      setDraft(saved)
      setActive(next)
      haptic('pick')
    },

    noteDragOver({ active: item, over }: DragOverEvent) {
      if (over && over.id !== item.id) haptic('move')
    },

    finishDrag() {
      endDragGesture()
      haptic('drop')
    },

    discardDraft,

    keepDraftUntilSaved(next: Layout) {
      setDraft(next)
      setDropped(saved)
    },

    /** Esc или системный жест. */
    cancelDrag() {
      endDragGesture()
      discardDraft()
    },
  }
}
