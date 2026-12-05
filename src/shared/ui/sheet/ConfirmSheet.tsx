import type { ReactNode } from 'react'
import { Sheet } from './Sheet'
import { SheetActions } from './SheetActions'
import { closeSheet } from './sheetStore'

export interface ConfirmSheetProps {
  title: string
  description: ReactNode
  confirmLabel: string
  onConfirm: () => void
  /** danger — для необратимого; plain — когда действие просто стоит переспросить. */
  tone?: 'danger' | 'plain'
}

/** После подтверждения шторка закрывается сама. */
export function ConfirmSheet({ title, description, confirmLabel, onConfirm, tone = 'danger' }: ConfirmSheetProps) {
  return (
    <Sheet title={title} description={description}>
      <SheetActions focusClose>
        <button
          className={tone === 'danger' ? 'btn danger' : 'btn'}
          type="button"
          onClick={() => {
            onConfirm()
            closeSheet()
          }}
        >
          {confirmLabel}
        </button>
      </SheetActions>
    </Sheet>
  )
}
