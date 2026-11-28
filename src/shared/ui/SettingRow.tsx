import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { RowText } from './RowText'

interface SettingRowProps {
  title: ReactNode
  meta?: ReactNode
  /** Слева от текста: аватар или эмодзи. */
  leading?: ReactNode
  /** Справа от текста. У строки-действия по умолчанию стоит шеврон. */
  trailing?: ReactNode
  /** Строка-кнопка. */
  onClick?: () => void
  disabled?: boolean
  /** Опасное действие: красный текст, без шеврона. */
  danger?: boolean
}

/** Строка настроек: кнопка или просто сведения — смотря что передали. */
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
