import {
  ChevronLeft,
  Ellipsis,
  EllipsisVertical,
  Lock,
  MonitorDown,
  Share,
  SquarePlus,
  type LucideIcon,
} from 'lucide-react'
import { useT, type MessageKey } from '@/shared/i18n'
import { AppTile } from './AppTile'
import { Lines } from './Lines'
import { Mock } from './Mock'
import { Target } from './Target'

/*
 * Схемы шагов установки — по одной на шаг, в порядке инструкций: iPhone и iPad, Android,
 * компьютер. Общие детали (рамка, цель нажатия, полоски, значок) — в соседних файлах.
 */

/** Safari на iPhone: меню «⋯» у адресной строки внизу и пункт «Поделиться» в нём. */
export function SafariMenuPicture() {
  const t = useT()
  return (
    <Mock place="bottom">
      <span className="mock-popover right">
        <Target>
          <span className="mock-row strong">
            <Share size={14} /> {t('install.ui.share')}
          </span>
        </Target>
        <Lines widths={[60]} />
      </span>
      <span className="mock-bar">
        <span className="mock-icon">
          <ChevronLeft size={16} />
        </span>
        <span className="mock-address">
          <Lock size={10} /> {window.location.host}
        </span>
        <Target round>
          <span className="mock-icon">
            <Ellipsis size={16} />
          </span>
        </Target>
      </span>
    </Mock>
  )
}

/** Адресная строка браузера наверху телефона и кнопка справа от неё: меню ⋮ или «Поделиться». */
export function AddressBarPicture({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <Mock place="top">
      <span className="mock-bar">
        <span className="mock-address wide">
          <Lock size={10} /> {window.location.host}
        </span>
        <Target round>
          <span className="mock-icon">
            <Icon size={16} />
          </span>
        </Target>
      </span>
      <span className="mock-page">
        <i className="mock-line" style={{ width: '70%' }} />
        <i className="mock-line" style={{ width: '45%' }} />
      </span>
    </Mock>
  )
}

/** Окно «Поделиться» на iPhone: ряд контактов, список действий и нужный пункт внизу. */
export function ShareSheetPicture() {
  const t = useT()
  return (
    <Mock place="bottom">
      <span className="mock-sheet">
        <span className="mock-circles">
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="mock-list">
          <Lines widths={[55, 40]} />
          <Target>
            <span className="mock-row strong spread">
              {t('install.ui.addHome')} <SquarePlus size={14} />
            </span>
          </Target>
        </span>
      </span>
    </Mock>
  )
}

/** Последний шаг на iPhone: название, переключатель «веб-приложение» и кнопка «Добавить». */
export function AddHomePicture() {
  const t = useT()
  return (
    <Mock place="top">
      <span className="mock-sheet top">
        <span className="mock-header">
          <span className="mock-muted">{t('install.ui.cancel')}</span>
          <Target>
            <span className="mock-action">{t('install.ui.add')}</span>
          </Target>
        </span>
        <span className="mock-row">
          <AppTile />
          <span className="mock-name">{t('app.name')}</span>
        </span>
        <span className="mock-row spread">
          {t('install.ui.webApp')}
          <i className="mock-switch" />
        </span>
      </span>
    </Mock>
  )
}

/** Открытое меню браузера на Android с пунктом «Установить приложение». */
export function BrowserMenuPicture() {
  const t = useT()
  return (
    <Mock place="top">
      <span className="mock-popover right top">
        <Lines widths={[60, 45]} />
        <Target>
          <span className="mock-row strong">
            <MonitorDown size={14} /> {t('install.ui.installApp')}
          </span>
        </Target>
        <Lines widths={[50]} />
      </span>
    </Mock>
  )
}

interface DialogPictureProps {
  title: MessageKey
  confirm: MessageKey
}

/** Окно подтверждения браузера: значок, название, «Отмена» и кнопка, на которую нажать. */
export function DialogPicture({ title, confirm }: DialogPictureProps) {
  const t = useT()
  return (
    <Mock place="center">
      <span className="mock-dialog">
        <span className="mock-title">{t(title)}</span>
        <span className="mock-row">
          <AppTile />
          <span className="mock-stack">
            <span className="mock-name">{t('app.name')}</span>
            <span className="mock-muted">{window.location.host}</span>
          </span>
        </span>
        <span className="mock-buttons">
          <span className="mock-muted">{t('install.ui.cancel')}</span>
          <Target>
            <span className="mock-action filled">{t(confirm)}</span>
          </Target>
        </span>
      </span>
    </Mock>
  )
}

/** Окно браузера на компьютере: значок установки в правом конце адресной строки. */
export function DesktopBarPicture() {
  return (
    <Mock place="top">
      <span className="mock-window">
        <span className="mock-tabs">
          <i />
          <i />
          <i />
          <span className="mock-tab" />
        </span>
        <span className="mock-bar">
          <span className="mock-address wide">
            <Lock size={10} /> {window.location.host}
            <Target round>
              <span className="mock-icon small">
                <MonitorDown size={13} />
              </span>
            </Target>
          </span>
          <span className="mock-icon">
            <EllipsisVertical size={15} />
          </span>
        </span>
      </span>
      <span className="mock-page">
        <i className="mock-line" style={{ width: '60%' }} />
        <i className="mock-line" style={{ width: '40%' }} />
      </span>
    </Mock>
  )
}

/** Готово: приложение в своём окне, а его значок — в Dock на Mac или на панели задач Windows. */
export function DockPicture({ mac }: { mac: boolean }) {
  const t = useT()
  return (
    <Mock place="bottom">
      <span className="mock-app-window">
        <span className="mock-row">
          <AppTile size={16} />
          <span className="mock-name">{t('app.name')}</span>
        </span>
        <i className="mock-line" style={{ width: '70%' }} />
      </span>
      <span className={mac ? 'mock-dock' : 'mock-dock taskbar'}>
        {!mac && <i className="mock-start" />}
        <i />
        <i />
        <Target>
          <AppTile size={mac ? 30 : 24} />
        </Target>
        <i />
      </span>
    </Mock>
  )
}

/** Строка меню Mac: «Файл» и пункт «Добавить в Dock» в нём. */
export function MacFileMenuPicture() {
  const t = useT()
  return (
    <Mock place="top">
      <span className="mock-menubar">
        <b>Safari</b>
        <Target>
          <span>{t('install.ui.file')}</span>
        </Target>
        <span>{t('install.ui.edit')}</span>
        <span>{t('install.ui.view')}</span>
      </span>
      <span className="mock-popover left">
        <Lines widths={[55, 70]} />
        <Target>
          <span className="mock-row strong">{t('install.ui.addDock')}</span>
        </Target>
        <Lines widths={[45]} />
      </span>
    </Mock>
  )
}
