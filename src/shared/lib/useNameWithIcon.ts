import { useSuggestedEmoji } from './emoji/useSuggestedEmoji'
import { useNameField } from './useNameField'

/**
 * Название с иконкой, подобранной по нему, и ошибкой «такое уже есть» — состояние формы
 * продукта и ручной покупки. Правка названия снимает ошибку.
 * `fields` передаётся в NameIconFields как есть.
 */
export function useNameWithIcon(savedName = '', savedIcon: string | null = null) {
  const { name, changeName, rejectName, nameError, nameInput } = useNameField(savedName)
  const { icon, setIcon, options } = useSuggestedEmoji(name, savedIcon)

  return {
    name,
    icon,
    rejectName,
    fields: {
      name,
      onNameChange: changeName,
      icon,
      onIconChange: setIcon,
      icons: options,
      nameError,
      nameInput,
    },
  }
}
