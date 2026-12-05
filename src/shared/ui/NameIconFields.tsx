import type { InputHTMLAttributes, Ref } from 'react'
import { EmojiField } from './EmojiField'
import { TextField } from './TextField'

interface NameIconFieldsProps {
  id: string
  label: string
  placeholder?: string
  maxLength: number
  name: string
  onNameChange: (name: string) => void
  icon: string
  onIconChange: (icon: string) => void
  icons: string[]
  iconHint?: string
  enterKeyHint?: InputHTMLAttributes<HTMLInputElement>['enterKeyHint']
  nameError?: string | null
  nameInput?: Ref<HTMLInputElement>
  /** В шторке — да; на экране с другими полями — нет. */
  autoFocus?: boolean
}

export function NameIconFields({ nameInput, ...props }: NameIconFieldsProps) {
  return (
    <>
      <TextField
        id={props.id}
        label={props.label}
        placeholder={props.placeholder}
        value={props.name}
        onChange={props.onNameChange}
        maxLength={props.maxLength}
        enterKeyHint={props.enterKeyHint ?? 'done'}
        autoFocus={props.autoFocus ?? true}
        error={props.nameError}
        ref={nameInput}
      />
      <EmojiField value={props.icon} onChange={props.onIconChange} options={props.icons} hint={props.iconHint} />
    </>
  )
}
