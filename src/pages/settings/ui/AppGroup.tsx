import { useLayoutEffect, useRef, useState } from 'react'
import { StockDotSamples } from '@/entities/product'
import { InstallCard } from '@/features/install-app'
import { LANG_NAMES, LANGS, setLangSetting, useLang, useT, type LangSetting, type MessageKey } from '@/shared/i18n'
import {
  ACCENTS,
  BACKGROUNDS,
  DOT_PLACES,
  setAccent,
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
import { currentInstallTarget } from '@/shared/lib/install/install'
import { RowText, SettingSelect, SettingsGroup, SettingToggle } from '@/shared/ui'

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
  const { theme, background, accent, colorSafe, dotPlace, minimal } = useAppearance()
  // Под какое устройство показать установку; null — приложение уже установлено.
  const [install] = useState(currentInstallTarget)
  const swatchesRef = useRef<HTMLDivElement>(null)

  // Выбранный акцент может стоять за краем ленты: при открытии настроек лента встаёт так,
  // чтобы он был посередине (у начала и конца ленты прокрутка упирается в край).
  useLayoutEffect(() => {
    const swatches = swatchesRef.current
    const chosen = swatches?.querySelector<HTMLElement>('[aria-checked="true"]')
    if (!swatches || !chosen) return
    swatches.scrollLeft = chosen.offsetLeft + chosen.offsetWidth / 2 - swatches.clientWidth / 2
  }, [])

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
      {/* Акцентный цвет: лента кружков, каждый — своего оттенка. */}
      <div className="setting-row accent-row">
        <RowText title={t('settings.accent')} titleId="accent-label" />
        <div ref={swatchesRef} className="swatches" role="radiogroup" aria-labelledby="accent-label">
          {ACCENTS.map((option) => (
            <button
              key={option}
              className="swatch"
              type="button"
              role="radio"
              data-accent={option}
              aria-checked={option === accent}
              aria-label={t(`accent.${option}`)}
              onClick={() => setAccent(option)}
            />
          ))}
        </div>
      </div>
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
      {/* Установка и иконка — только в браузере: иконку берут в момент установки, а
          установленное приложение сменить её не может (решение 0021). Та же карточка, что под
          входом: в демо-режиме входа нет, а поставить приложение можно и позже. */}
      {install && (
        <div className="setting-row install-row">
          <InstallCard target={install} place="settings" />
        </div>
      )}
    </SettingsGroup>
  )
}
