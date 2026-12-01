import { useLang, useT } from '@/shared/i18n'
import { isStandalone } from '@/shared/lib/device'
import { openSheet, SettingRow, SettingsGroup } from '@/shared/ui'

/**
 * В браузере страница открывается новой вкладкой, приложение остаётся на месте. В установленном
 * приложении — в том же окне: так переход (@view-transition в index.html и privacy.html) держит
 * прежний экран до отрисовки нового, и iPhone не показывает между ними белый кадр.
 */
function openPrivacyPage(lang: string) {
  const url = `/privacy.html#${lang}`
  if (isStandalone()) window.location.assign(url)
  else window.open(url, '_blank', 'noopener')
}

/**
 * Отзыв автору (решение 0024) и страница о данных (решение 0026). Номер версии — под всеми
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
        onClick={() => openPrivacyPage(lang)}
      />
    </SettingsGroup>
  )
}
