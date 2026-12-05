import type { ReactNode } from 'react'
import { Sheet } from './Sheet'
import { SheetActions } from './SheetActions'

interface FormSheetProps {
  title: string
  description?: ReactNode
  submitLabel: string
  danger?: boolean
  disabled?: boolean
  onSubmit: () => void
  children: ReactNode
  footer?: ReactNode
}

export function FormSheet({ title, description, submitLabel, danger, disabled, onSubmit, children, footer }: FormSheetProps) {
  return (
    <Sheet title={title} description={description}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
      >
        {children}
        <SheetActions>
          <button className={danger ? 'btn danger' : 'btn'} type="submit" disabled={disabled}>
            {submitLabel}
          </button>
        </SheetActions>
        {footer}
      </form>
    </Sheet>
  )
}
