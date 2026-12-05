import { useState } from 'react'
import { useFieldError } from './useFieldError'

/** Название в форме и его ошибка «такое уже есть»: правка названия снимает ошибку. */
export function useNameField(savedName = '') {
  const [name, setName] = useState(savedName)
  const nameError = useFieldError()

  function changeName(next: string) {
    setName(next)
    nameError.clear()
  }

  return {
    name,
    changeName,
    /** Показать ошибку под названием, вернуть в него фокус и встряхнуть. */
    rejectName: nameError.reject,
    nameError: nameError.error,
    nameInput: nameError.input,
  }
}
