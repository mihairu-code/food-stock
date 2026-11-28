import { useT } from '@/shared/i18n'
import { openSheet, SettingRow, SettingsGroup } from '@/shared/ui'

/** Отзыв автору (решение 0024). Номер версии — под всеми настройками, на фоне (SettingsPage). */
export function FeedbackGroup() {
  const t = useT()
  return (
    <SettingsGroup label={t('settings.groupFeedback')}>
      <SettingRow
        title={t('settings.feedback')}
        meta={t('settings.feedbackMeta')}
        onClick={() => openSheet({ type: 'feedback' })}
      />
    </SettingsGroup>
  )
}
