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

/**
 * Нижняя шторка на нативном <dialog>: фокус остаётся внутри, Esc закрывает, на телефоне
 * её можно стянуть вниз. Монтируется только пока открыта — так форма внутри каждый раз чистая.
 */
export function Sheet({ title, description, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  // Нажатие началось на затемнении, а не на самой шторке.
  const pressedBackdrop = useRef(false)
  useSheetDismiss(ref)
  useFocusFieldOnTap(ref)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog || dialog.open) return
    // Сам showModal ставит фокус на первый элемент, и с прокруткой: iPhone, открывая
    // клавиатуру для поля у низа экрана, сдвигал весь экран вверх, шторка уезжала и потом
    // съезжала обратно. Пока содержимое inert, фокусу некуда встать, кроме самой шторки;
    // куда ему перейти, решается ниже — без прокрутки (`focusField`).
    const body = dialog.firstElementChild as HTMLElement | null
    if (body) body.inert = true
    dialog.showModal()
    if (body) body.inert = false
    // Первое поле ввода получает фокус — вызвать клавиатуру. А кнопка или плитка раздела
    // осталась бы с рамкой фокуса: нажатия по соседним плиткам фокус не забирают (чтобы не
    // пряталась клавиатура), и рамка висела бы на первой плитке, какую ни выбери. Тогда фокус
    // остаётся на шторке, если только элемент не попросил его явно (data-autofocus).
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
        // Закрывает только нажатие, которое и началось, и закончилось на затемнении. Шторка
        // под пальцем может сдвинуться (закрылась панель иконок, выехала клавиатура) — тогда
        // касание поля «заканчивается» на затемнении, и без этой проверки шторка закрывалась.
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
