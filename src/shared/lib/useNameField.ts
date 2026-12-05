import { useState } from 'react'
import { useFieldError } from './useFieldError'

/** Правка названия снимает ошибку «такое уже есть». */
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
    rejectName: nameError.reject,
    nameError: nameError.error,
    nameInput: nameError.input,
  }
}
