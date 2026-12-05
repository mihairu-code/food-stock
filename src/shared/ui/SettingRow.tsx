import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { RowText } from './RowText'

interface SettingRowProps {
  title: ReactNode
  meta?: ReactNode
  leading?: ReactNode
  /** По умолчанию у строки-кнопки — шеврон. */
  trailing?: ReactNode
  onClick?: () => void
  disabled?: boolean
  /** Красный текст, без шеврона. */
  danger?: boolean
}

export function SettingRow({ title, meta, leading, trailing, onClick, disabled, danger }: SettingRowProps) {
  const className = danger ? 'setting-row danger' : 'setting-row'
  const body = (
    <>
      {leading}
      <RowText title={title} meta={meta} />
      {trailing ?? (onClick && !danger && <ChevronRight className="chevron" size={18} aria-hidden="true" />)}
    </>
  )

  if (onClick) {
    return (
      <button className={className} type="button" disabled={disabled} onClick={onClick}>
        {body}
      </button>
    )
  }
  return <div className={className}>{body}</div>
}
