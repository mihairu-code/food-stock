import { Pencil, Trash2, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useT } from '@/shared/i18n'
import { RowText } from './RowText'
import { SortableRow } from './SortableRow'
import { SwipeRow } from './SwipeRow'

interface ListRowProps {
  id: string
  kind: string
  dragDescription: string
  icon: ReactNode
  name: string
  /** Совпадение с поиском, [start, end). */
  highlight?: { start: number; end: number }
  meta: string
  /** У ручной позиции покупок не задаётся — точки нет. */
  stock?: 'in' | 'low' | 'out'
  disabled?: boolean
  /** false — строка не видна (раздел свёрнут). */
  droppable?: boolean
  /** Копия под пальцем при перетаскивании: без SortableRow и SwipeRow. */
  ghost?: boolean
  /** Без него иконка и название — просто текст. */
  main?: { label: string; onClick: () => void }
  toggle: { label: string; icon: ReactNode; on?: boolean; onClick: () => void }
  editLabel: string
  onEdit: () => void
  removeLabel: string
  removeSwipeLabel: string
  onRemove: () => void
  /** Метка окон подсказок: data-coach «<метка>-row», «-main» и «-toggle». */
  coach?: string
}

/**
 * Строка продукта на «Доме» и в покупках. Свайп открывает «Изменить» и удаление; мышью
 * и с клавиатуры — карандаш и крестик слева от кнопки, чтобы она не уезжала из-под курсора.
 */
export function ListRow({
  id,
  kind,
  dragDescription,
  icon,
  name,
  highlight,
  meta,
  stock,
  disabled = false,
  droppable = true,
  ghost = false,
  main,
  toggle,
  editLabel,
  onEdit,
  removeLabel,
  removeSwipeLabel,
  onRemove,
  coach,
}: ListRowProps) {
  const t = useT()
  const highlighted = highlight ? (
    <>
      {name.slice(0, highlight.start)}
      <mark>{name.slice(highlight.start, highlight.end)}</mark>
      {name.slice(highlight.end)}
    </>
  ) : (
    name
  )
  // Точка после названия есть всегда: какую из двух показать, решает настройка «Где точка» в стилях.
  const title = stock ? (
    <>
      <span className="row-name-text">{highlighted}</span>
      <span className="stock-dot row-name-dot" aria-hidden="true" />
    </>
  ) : (
    highlighted
  )
  const text = <RowText title={title} meta={meta} />

  const row = (
    <div className="row" data-stock={stock}>
      {main ? (
        <button
          className="row-main"
          type="button"
          disabled={disabled}
          aria-label={main.label}
          data-coach={coach && `${coach}-main`}
          onClick={main.onClick}
        >
          {icon}
          {text}
        </button>
      ) : (
        <>
          {icon}
          {text}
        </>
      )}
      <button className="icon-btn row-hover-action" type="button" disabled={disabled} aria-label={editLabel} onClick={onEdit}>
        <Pencil size={16} />
      </button>
      <button
        className="icon-btn row-hover-action"
        type="button"
        disabled={disabled}
        aria-label={removeLabel}
        onClick={onRemove}
      >
        <X size={18} />
      </button>
      <button
        className="list-toggle"
        type="button"
        disabled={disabled}
        data-coach={coach && `${coach}-toggle`}
        data-on={toggle.on}
        aria-label={toggle.label}
        onClick={toggle.onClick}
      >
        {toggle.icon}
      </button>
    </div>
  )

  if (ghost) return row

  return (
    <SortableRow id={id} kind={kind} label={name} description={dragDescription} disabled={disabled} droppable={droppable}>
      <SwipeRow
        disabled={disabled}
        coach={coach && `${coach}-row`}
        actions={[
          { label: t('common.edit'), icon: <Pencil size={20} />, tone: 'accent', onSelect: onEdit },
          { label: removeSwipeLabel, icon: <Trash2 size={20} />, tone: 'danger', onSelect: onRemove },
        ]}
      >
        {row}
      </SwipeRow>
    </SortableRow>
  )
}
