import { useT } from '@/shared/i18n'
import { APP_VERSION } from '@/shared/lib/appVersion'
import { openSheet, SettingRow, SettingsGroup } from '@/shared/ui'

/** Отзыв автору и номер версии: по нему разбирают отзывы (решение 0024). */
export function FeedbackGroup() {
  const t = useT()
  return (
    <SettingsGroup label={t('settings.groupFeedback')}>
      <SettingRow
        title={t('settings.feedback')}
        meta={t('settings.feedbackMeta')}
        onClick={() => openSheet({ type: 'feedback' })}
      />
      <SettingRow title={t('settings.version', { version: APP_VERSION })} />
    </SettingsGroup>
  )
}
