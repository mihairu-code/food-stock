import { useState } from 'react'
import { useJoinByLink } from '@/entities/invite'
import { useT } from '@/shared/i18n'
import { useFieldError } from '@/shared/lib/useFieldError'
import { closeSheet, FormSheet, TextField } from '@/shared/ui'

/** Вступление в чужой дом по вставленной ссылке — для приложения на экране «Домой», куда ссылку не открыть. */
export function JoinHouseholdSheet() {
  const t = useT()
  const { joinByLink, joining } = useJoinByLink()
  const [text, setText] = useState('')
  // Ссылку целиком заменяют, а не правят: при ошибке она выделяется вся.
  const { input: linkInput, ...linkError } = useFieldError('all')

  function changeText(next: string) {
    setText(next)
    linkError.clear()
  }

  return (
    <FormSheet
      title={t('join.title')}
      description={t('join.description')}
      submitLabel={t('join.submit')}
      disabled={!text.trim() || joining}
      onSubmit={() => {
        linkError.clear()
        joinByLink(text, { onJoined: closeSheet, onFail: linkError.reject })
      }}
    >
      <TextField
        id="join-link"
        label={t('invite.title')}
        value={text}
        onChange={changeText}
        autoFocus
        autoCapitalize="none"
        spellCheck={false}
        error={linkError.error}
        ref={linkInput}
      />
    </FormSheet>
  )
}
