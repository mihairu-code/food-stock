import { useCallback, useRef, useState } from 'react'
import { focusField, shakeField, type FieldSelection } from './fieldFocus'

/** `input` отдаётся полю: через него reject ставит фокус в том же обработчике нажатия — только так iPhone открывает клавиатуру. */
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
