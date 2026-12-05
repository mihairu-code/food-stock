import type { ReactNode } from 'react'

interface RowTextProps {
  title: ReactNode
  meta?: ReactNode
  /** Для aria-labelledby соседнего элемента. */
  titleId?: string
  /** Текст становится <label> этого поля. */
  labelFor?: string
}

/** Всё внутри span: текст стоит и в кнопках, и в label, где блочные теги недопустимы. */
export function RowText({ title, meta, titleId, labelFor }: RowTextProps) {
  const content = (
    <>
      <span className="row-name" id={titleId}>
        {title}
      </span>
      {meta && <span className="row-meta">{meta}</span>}
    </>
  )
  return labelFor ? (
    <label className="row-text" htmlFor={labelFor}>
      {content}
    </label>
  ) : (
    <span className="row-text">{content}</span>
  )
}
