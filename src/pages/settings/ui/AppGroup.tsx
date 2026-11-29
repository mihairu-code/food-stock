import { StockDotSamples } from '@/entities/product'
import { LANG_NAMES, LANGS, setLangSetting, useLang, useT, type LangSetting, type MessageKey } from '@/shared/i18n'
import {
  BACKGROUNDS,
  DOT_PLACES,
  setBackground,
  setColorSafe,
  setDotPlace,
  setMinimal,
  setTheme,
  useAppearance,
  type Background,
  type DotPlace,
  type ThemeSetting,
} from '@/shared/lib/appearance'
import { SettingSelect, SettingsGroup, SettingToggle } from '@/shared/ui'
import { AccentPicker } from './AccentPicker'
import { AppIconPicker } from './AppIconPicker'

const BACKGROUND_LABELS: Record<Background, MessageKey> = {
  koi: 'settings.backgroundKoi',
  dots: 'settings.backgroundDots',
  plain: 'settings.backgroundPlain',
}

const DOT_PLACE_LABELS: Record<DotPlace, MessageKey> = {
  'icon-right': 'settings.dotPlaceIconRight',
  'icon-left': 'settings.dotPlaceIconLeft',
  'after-name': 'settings.dotPlaceAfterName',
}

/** Приложение: язык, оформление и фон, точки наличия и иконка. Выбор хранится на устройстве, а не в доме. */
export function AppGroup() {
  const t = useT()
  const { setting } = useLang()
  const { theme, background, colorSafe, dotPlace, minimal } = useAppearance()

  return (
    <SettingsGroup label={t('settings.groupApp')}>
      <SettingSelect
        id="language"
        title={t('settings.language')}
        value={setting}
        onChange={(value) => setLangSetting(value as LangSetting)}
      >
        <option value="auto">{t('settings.languageAuto')}</option>
        {LANGS.map((code) => (
          <option key={code} value={code} lang={code}>
            {LANG_NAMES[code]}
          </option>
        ))}
      </SettingSelect>
      <SettingSelect
        id="theme"
        title={t('settings.theme')}
        value={theme}
        onChange={(value) => setTheme(value as ThemeSetting)}
      >
        <option value="auto">{t('settings.themeAuto')}</option>
        <option value="light">{t('settings.themeLight')}</option>
        <option value="dark">{t('settings.themeDark')}</option>
      </SettingSelect>
      <SettingSelect
        id="background"
        title={t('settings.background')}
        value={background}
        onChange={(value) => setBackground(value as Background)}
      >
        {BACKGROUNDS.map((option) => (
          <option key={option} value={option}>
            {t(BACKGROUND_LABELS[option])}
          </option>
        ))}
      </SettingSelect>
      <AccentPicker />
      <SettingToggle
        id="color-safe"
        title={t('settings.colorSafe')}
        meta={
          <>
            {t('settings.colorSafeMeta')}
            <StockDotSamples />
          </>
        }
        checked={colorSafe}
        onChange={setColorSafe}
      />
      <SettingSelect
        id="dot-place"
        title={t('settings.dotPlace')}
        value={dotPlace}
        onChange={(value) => setDotPlace(value as DotPlace)}
      >
        {DOT_PLACES.map((place) => (
          <option key={place} value={place}>
            {t(DOT_PLACE_LABELS[place])}
          </option>
        ))}
      </SettingSelect>
      <SettingToggle
        id="minimal"
        title={t('settings.minimal')}
        meta={t('settings.minimalMeta')}
        checked={minimal}
        onChange={setMinimal}
      />
      <AppIconPicker />
    </SettingsGroup>
  )
}
