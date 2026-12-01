import { ChevronDown, Download, Monitor, Smartphone } from 'lucide-react'
import { useState } from 'react'
import { AppIconTiles } from '@/features/choose-app-icon'
import { useT } from '@/shared/i18n'
import type { InstallTarget } from '@/shared/lib/install/install'
import { promptInstall, useCanPromptInstall } from '@/shared/lib/install/installPrompt'
import { installLead } from '../model/installLead'
import { InstallSteps } from './InstallSteps'

/**
 * Под входом: можно остаться в браузере, а можно поставить приложение. Где браузер
 * умеет ставить сам (Chrome, Edge), — кнопка «Установить»; иначе и в запас — шаги.
 * Подпись к шагам одна и та же с кнопкой и без неё: когда кнопка уходит, остальное не прыгает.
 * Иконку выбирают здесь же: установленное приложение сменить её уже не может (решение 0021).
 */
export function InstallCard({ target }: { target: InstallTarget }) {
  const t = useT()
  const canPrompt = useCanPromptInstall()
  const [open, setOpen] = useState(false)
  const phone = target.device === 'iphone' || target.device === 'ipad' || target.device === 'android'
  const Icon = phone ? Smartphone : Monitor

  return (
    <section className="card install-card" aria-labelledby="install-title">
      <h2 className="install-title" id="install-title">
        <Icon size={18} aria-hidden="true" /> {t('install.title')}
      </h2>
      <p className="install-lead">{t(installLead(target))}</p>
      {target.method !== 'none' && (
        <>
          <p className="install-icon-label" id="install-icon-label">
            {t('install.chooseIcon')}
          </p>
          <AppIconTiles labelledBy="install-icon-label" />
        </>
      )}
      {canPrompt && (
        <button className="btn" type="button" onClick={promptInstall}>
          <Download size={16} aria-hidden="true" /> {t('install.button')}
        </button>
      )}
      {target.method !== 'none' && (
        <button
          className="btn subtle install-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="install-steps"
          onClick={() => setOpen(!open)}
        >
          {t('install.howTo', { device: t(`install.device.${target.device}`) })}
          <ChevronDown size={16} aria-hidden="true" />
        </button>
      )}
      {open && <InstallSteps id="install-steps" target={target} />}
    </section>
  )
}
