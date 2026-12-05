import { useEffect, useId, useRef, type ReactNode } from 'react'
import { focusField, textField } from './focusField'
import { closeSheet } from './sheetStore'
import { useFocusFieldOnTap } from './useFocusFieldOnTap'
import { useSheetDismiss } from './useSheetDismiss'

const FOCUSABLE = 'input:not([type="hidden"]), textarea, select, button, a[href], [tabindex]:not([tabindex="-1"])'

/** Первый элемент, на который фокус встал бы сам: так выбирает его и showModal. */
function firstFocusable(dialog: HTMLDialogElement): HTMLElement | null {
  for (const element of dialog.querySelectorAll<HTMLElement>(FOCUSABLE)) {
    if (element.matches(':disabled') || element.closest('[inert]') || element.getClientRects().length === 0) continue
    return element
  }
  return null
}

interface SheetProps {
  title: string
  description?: ReactNode
  children: ReactNode
}

/** Шторка на <dialog>. Монтируется, только пока открыта, — форма внутри каждый раз чистая. */
export function Sheet({ title, description, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const pressedBackdrop = useRef(false)
  useSheetDismiss(ref)
  useFocusFieldOnTap(ref)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog || dialog.open) return
    // showModal ставит фокус с прокруткой, и iPhone сдвигал экран вместе со шторкой. Пока
    // содержимое inert, фокус встаёт на саму шторку; дальше — focusField, без прокрутки.
    const body = dialog.firstElementChild as HTMLElement | null
    if (body) body.inert = true
    dialog.showModal()
    if (body) body.inert = false
    // Фокус — в первое поле ввода (вызвать клавиатуру) или в data-autofocus;
    // на кнопке или плитке висела бы рамка фокуса.
    const requested = dialog.querySelector<HTMLElement>('[data-autofocus]')
    const field = textField(requested ?? firstFocusable(dialog))
    if (field) focusField(field)
    else (requested ?? dialog).focus({ preventScroll: true })
  }, [])

  return (
    <dialog
      ref={ref}
      className="sheet"
      tabIndex={-1}
      aria-labelledby={titleId}
      onClose={closeSheet}
      onCancel={(event) => {
        event.preventDefault()
        closeSheet()
      }}
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === ref.current
      }}
      onClick={(event) => {
        // Только нажатие, начатое и законченное на затемнении: шторка под пальцем может
        // сдвинуться, и касание поля «закончится» на затемнении.
        if (event.target === ref.current && pressedBackdrop.current) closeSheet()
      }}
    >
      <div className="sheet-body">
        <div className="sheet-grip" aria-hidden="true" />
        <h2 id={titleId}>{title}</h2>
        {description && <p className="sheet-description">{description}</p>}
        {children}
      </div>
    </dialog>
  )
}
