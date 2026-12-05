import type { ReactNode } from 'react'
import { useT } from '@/shared/i18n'
import { closeSheet } from './sheetStore'

interface SheetActionsProps {
  children?: ReactNode
  closeLabel?: string
  /** Фокус сразу на закрывающей кнопке — в подтверждениях опасных действий. */
  focusClose?: boolean
}

export function SheetActions({ children, closeLabel, focusClose = false }: SheetActionsProps) {
  const t = useT()
  return (
    <div className="sheet-actions">
      {/* autoFocus в шторке не работает: фокус по data-autofocus ставит Sheet после открытия. */}
      <button className="btn subtle" type="button" onClick={closeSheet} data-autofocus={focusClose || undefined}>
        {closeLabel ?? t('common.cancel')}
      </button>
      {children}
    </div>
  )
}
