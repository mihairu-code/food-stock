import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { ReactNode } from 'react'
import { SORT_TRANSITION } from '@/shared/lib/drag/dragMotion'

interface SortableRowProps {
  id: string
  kind: string
  label: string
  description: string
  disabled?: boolean
  droppable?: boolean
  /** Готовым элементом, а не функцией: при частых обновлениях во время перетаскивания он не перерисовывается. */
  children: ReactNode
}

export function SortableRow({ id, kind, label, description, disabled = false, droppable = true, children }: SortableRowProps) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id,
    data: { kind },
    transition: SORT_TRANSITION,
    disabled: { draggable: disabled, droppable: !droppable },
    attributes: { role: 'group', roleDescription: description },
  })

  return (
    <div
      ref={setNodeRef}
      className="sortable-row"
      data-dragging={isDragging}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      aria-label={label}
    >
      {children}
    </div>
  )
}
