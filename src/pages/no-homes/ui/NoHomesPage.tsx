import { useState } from 'react'
import { useCreateHousehold } from '@/entities/household'
import { useJoinByLink } from '@/entities/invite'
import { HOME_EMOJIS } from '@/features/household-form'
import { useT } from '@/shared/i18n'
import { useFieldError } from '@/shared/lib/useFieldError'
import { AuthScreen, NameIconFields, TextField } from '@/shared/ui'

/**
 * Домов не осталось: человек ушёл из единственного чужого дома или его оттуда убрали
 * (дополнение к решению 0027). Вместо молча созданного пустого дома — одна карточка: создать
 * свой («Наш дом» по умолчанию) или вступить в чужой по ссылке. Домика над заголовком нет —
 * дома как раз и нет. `displayName` — имя человека в новом доме.
 */
export function NoHomesPage({ displayName }: { displayName: string }) {
  const t = useT()
  const create = useCreateHousehold()
  const { joinByLink, joining } = useJoinByLink()
  const [name, setName] = useState(() => t('home.defaultName'))
  const [icon, setIcon] = useState('')
  const [link, setLink] = useState('')
  // Ссылку целиком заменяют, а не правят: при ошибке она выделяется вся.
  const { input: linkInput, ...linkError } = useFieldError('all')
  const busy = create.isPending || joining

  return (
    <AuthScreen title={t('noHomes.title')} lead={t('noHomes.lead')} showHome={false}>
      <div className="card no-homes-card">
        <form
          className="no-homes-part"
          onSubmit={(event) => {
            event.preventDefault()
            if (name.trim() && !busy) create.mutate({ name: name.trim(), icon, displayName })
          }}
        >
          <h2 className="no-homes-heading">{t('homeSheet.newTitle')}</h2>
          <NameIconFields
            id="no-homes-name"
            label={t('renameHome.label')}
            maxLength={80}
            name={name}
            onNameChange={setName}
            icon={icon}
            onIconChange={setIcon}
            icons={HOME_EMOJIS}
            iconHint={t('homeSheet.iconHint')}
            enterKeyHint="go"
            autoFocus={false}
          />
          <button className="btn" type="submit" disabled={!name.trim() || busy}>
            {t('noHomes.create')}
          </button>
        </form>
        <p className="no-homes-or">{t('noHomes.or')}</p>
        <form
          className="no-homes-part"
          onSubmit={(event) => {
            event.preventDefault()
            if (!link.trim() || busy) return
            linkError.clear()
            joinByLink(link, { onFail: linkError.reject })
          }}
        >
          <h2 className="no-homes-heading">{t('noHomes.invited')}</h2>
          <TextField
            id="no-homes-link"
            label={t('invite.title')}
            value={link}
            onChange={(next) => {
              setLink(next)
              linkError.clear()
            }}
            inputMode="url"
            enterKeyHint="go"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            error={linkError.error}
            ref={linkInput}
          />
          <button className="btn subtle" type="submit" disabled={!link.trim() || busy}>
            {t('join.submit')}
          </button>
        </form>
      </div>
    </AuthScreen>
  )
}
