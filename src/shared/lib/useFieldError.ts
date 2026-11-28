import { useCallback, useRef, useState } from 'react'
import { focusField, shakeField, type FieldSelection } from './fieldFocus'

/**
 * Ошибка поля формы, которую показывают при попытке отправить: текст под полем, фокус
 * в поле и встряска при каждой новой попытке. Стоит исправить значение — ошибка уходит.
 * `input` отдаётся полю (TextField, атрибут ref): через него reject ставит фокус сразу, в том же
 * обработчике нажатия, — только так на iPhone открывается клавиатура.
 */
export function useFieldError(selection: FieldSelection = 'end') {
  const [error, setError] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)

  const reject = useCallback(
    (message: string) => {
      setError(message)
      const field = input.current
      if (!field) return
      focusField(field, selection)
      shakeField(field)
    },
    [selection],
  )

  const clear = useCallback(() => setError(null), [])

  return { error, input, reject, clear }
}
