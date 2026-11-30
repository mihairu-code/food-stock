import { useState } from 'react'
import { useCreateHousehold, useUpdateHousehold } from '@/entities/household'
import { useT } from '@/shared/i18n'
import { firstName, savedName } from '@/shared/lib/userName'
import { useSession } from '@/shared/session'
import { closeSheet, FormSheet, NameIconFields } from '@/shared/ui'

/** Быстрый выбор аватарки дома; остальные иконки — в панели. */
const HOME_EMOJIS = ['🏠', '🏡', '🏢', '🏰', '⛺']

/**
 * Название и аватарка дома. Меняет их владелец; с `create` — те же поля для нового своего
 * дома из меню домов (решение 0027): он создаётся и сразу открывается.
 */
export function HouseholdSheet({ create = false }: { create?: boolean }) {
  const t = useT()
  const { user, household } = useSession()
  const update = useUpdateHousehold()
  const createHousehold = useCreateHousehold()
  const [name, setName] = useState(create ? '' : household.name)
  const [icon, setIcon] = useState(create ? '' : (household.icon ?? ''))

  function saveHousehold() {
    const next = name.trim()
    if (!next) return
    if (create) createHousehold.mutate({ name: next, icon, displayName: savedName() || firstName(user.name) })
    else update.mutate({ name: next, icon: icon || null })
    closeSheet()
  }

  return (
    <FormSheet
      title={t(create ? 'homeSheet.newTitle' : 'homeSheet.title')}
      description={create ? t('homeSheet.newText') : undefined}
      submitLabel={t(create ? 'common.create' : 'common.save')}
      disabled={!name.trim()}
      onSubmit={saveHousehold}
    >
      <NameIconFields
        id="home-name"
        label={t('renameHome.label')}
        maxLength={80}
        name={name}
        onNameChange={setName}
        icon={icon}
        onIconChange={setIcon}
        icons={HOME_EMOJIS}
        iconHint={t('homeSheet.iconHint')}
      />
    </FormSheet>
  )
}
