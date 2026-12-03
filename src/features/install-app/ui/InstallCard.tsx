import { ChevronDown, Download, Monitor, Smartphone } from 'lucide-react'
import { useId, useState } from 'react'
import { AppIconTiles } from './AppIconTiles'
import { useT } from '@/shared/i18n'
import type { InstallTarget } from '@/shared/lib/install/install'
import { promptInstall, useCanPromptInstall } from '@/shared/lib/install/installPrompt'
import { installLead } from '../model/installLead'
import { InstallSteps } from './InstallSteps'

/**
 * Где стоит карточка: под входом — отдельной карточкой; в настройках — строкой группы
 * «Приложение»; в шторке из совета — без своего заголовка, его даёт шторка.
 */
export type InstallPlace = 'welcome' | 'settings' | 'sheet'

/**
 * Можно остаться в браузере, а можно поставить приложение. Где браузер умеет ставить сам
 * (Chrome, Edge), — кнопка «Установить»; иначе и в запас — шаги. Подпись к шагам одна и та же
 * с кнопкой и без неё: когда кнопка уходит, остальное не прыгает. Иконку выбирают здесь же:
 * установленное приложение сменить её уже не может (решение 0021).
 */
export function InstallCard({ target, place }: { target: InstallTarget; place: InstallPlace }) {
  const t = useT()
  const canPrompt = useCanPromptInstall()
  const [open, setOpen] = useState(false)
  const titleId = useId()
  const iconLabelId = useId()
  const stepsId = useId()
  const phone = target.device === 'iphone' || target.device === 'ipad' || target.device === 'android'
  const Icon = phone ? Smartphone : Monitor
  const frame = place === 'welcome' ? 'card install-card' : `install-card install-${place}`

  return (
    <section className={frame} aria-labelledby={place === 'sheet' ? undefined : titleId}>
      {place !== 'sheet' && (
        <h2 className="install-title" id={titleId}>
          <Icon size={18} aria-hidden="true" /> {t('install.title')}
        </h2>
      )}
      <p className="install-lead">{t(installLead(target))}</p>
      {target.method !== 'none' && (
        <>
          <p className="install-icon-label" id={iconLabelId}>
            {t('install.chooseIcon')}
          </p>
          <AppIconTiles labelledBy={iconLabelId} />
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
          aria-controls={stepsId}
          onClick={() => setOpen(!open)}
        >
          {t('install.howTo', { device: t(`install.device.${target.device}`) })}
          <ChevronDown size={16} aria-hidden="true" />
        </button>
      )}
      {open && <InstallSteps id={stepsId} target={target} />}
    </section>
  )
}
