import { useLang, useT } from '@/shared/i18n'
import { openSheet, SettingRow, SettingsGroup } from '@/shared/ui'

/**
 * Отзыв автору (решение 0024) и страница о данных (решение 0025). Номер версии — под всеми
 * настройками, на фоне (SettingsPage).
 */
export function FeedbackGroup() {
  const t = useT()
  const { lang } = useLang()
  return (
    <SettingsGroup label={t('settings.groupFeedback')}>
      <SettingRow
        title={t('settings.feedback')}
        meta={t('settings.feedbackMeta')}
        onClick={() => openSheet({ type: 'feedback' })}
      />
      {/* Отдельная страница без входа (public/privacy.html): её же видит Google на экране согласия. */}
      <SettingRow
        title={t('settings.privacy')}
        meta={t('settings.privacyMeta')}
        onClick={() => window.open(`/privacy.html#${lang}`, '_blank', 'noopener')}
      />
    </SettingsGroup>
  )
}
