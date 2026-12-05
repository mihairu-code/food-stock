import type { InputHTMLAttributes, Ref } from 'react'

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'value' | 'onChange'> {
  id: string
  label: string
  value: string
  /** Без обработчика поле только для чтения. */
  onChange?: (value: string) => void
  error?: string | null
  /** Из useFieldError: ошибка возвращает фокус в поле и встряхивает его. */
  ref?: Ref<HTMLInputElement>
}

/** Остальные атрибуты уходят в <input> как есть. */
export function TextField({ id, label, value, onChange, error, ref, ...input }: TextFieldProps) {
  const errorId = `${id}-error`

  return (
    <div className="field" data-invalid={Boolean(error)}>
      <label htmlFor={id}>{label}</label>
      <input
        ref={ref}
        id={id}
        type="text"
        autoComplete="off"
        value={value}
        readOnly={!onChange}
        onChange={onChange && ((event) => onChange(event.target.value))}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...input}
      />
      {error && (
        <p className="field-error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
