import { useLang, useT } from '@/shared/i18n'
import { isStandalone } from '@/shared/lib/device'
import { openSheet, SettingRow, SettingsGroup } from '@/shared/ui'

/** В установленном приложении — в том же окне: @view-transition держит прежний экран, и iPhone не показывает белый кадр. */
function openPrivacyPage(lang: string) {
  const url = `/privacy.html#${lang}`
  if (isStandalone()) window.location.assign(url)
  else window.open(url, '_blank', 'noopener')
}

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
      {/* Отдельная страница без входа: её же видит Google на экране согласия. */}
      <SettingRow
        title={t('settings.privacy')}
        meta={t('settings.privacyMeta')}
        onClick={() => openPrivacyPage(lang)}
      />
    </SettingsGroup>
  )
}
