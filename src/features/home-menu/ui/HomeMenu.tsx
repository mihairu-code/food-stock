import { Plus } from 'lucide-react'
import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { OWN_HOMES_LIMIT } from '@/entities/household'
import { useT } from '@/shared/i18n'
import { notify } from '@/shared/lib/toast'
import { useSession } from '@/shared/session'
import { openSheet } from '@/shared/ui'
import { useCloseOnOutside } from '../lib/useCloseOnOutside'
import { useMenuFit } from '../lib/useMenuFit'

/**
 * Меню домов из аватарки в шапке (решение 0027). Сверху плавно опускается вуаль цвета фона:
 * под ней прячутся заголовок, итог экрана и «Добавить», и кружки ничего не перекрывают.
 * Другие дома выезжают из аватарки влево, «+» — вниз под неё. Подписи — только если
 * помещаются на этом экране. Нажатие на дом открывает его только на этом устройстве.
 * Закрывается повторным нажатием на аватарку, нажатием мимо, прокруткой или свайпом
 * экрана и Escape.
 */
export function HomeMenu({ face }: { face: ReactNode }) {
  const t = useT()
  const { household, memberships, selectHousehold } = useSession()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const avatar = useRef<HTMLButtonElement>(null)
  const others = memberships.filter((membership) => membership.household.id !== household.id)
  const owned = memberships.filter((membership) => membership.role === 'owner').length
  const fit = useMenuFit(others.length)

  useCloseOnOutside(open, root, () => setOpen(false), () => avatar.current?.focus())

  function addHome() {
    setOpen(false)
    // Предел своих домов известен заранее (0017): спрашивать базу, чтобы услышать отказ, незачем.
    if (owned >= OWN_HOMES_LIMIT) notify('limit.households', { count: OWN_HOMES_LIMIT })
    else openSheet({ type: 'new-home' })
  }

  return (
    <div
      ref={root}
      className="home-menu"
      data-open={open}
      data-labels={fit.labels}
      style={{ '--count': others.length } as CSSProperties}
    >
      {open && (
        <button
          className="home-menu-backdrop"
          type="button"
          tabIndex={-1}
          aria-label={t('homeMenu.close')}
          onClick={() => setOpen(false)}
        />
      )}
      <div className="home-menu-veil" aria-hidden="true">
        <span className="kicker">{t('homeMenu.label')}</span>
      </div>
      <button
        ref={avatar}
        className="avatar home-menu-avatar"
        type="button"
        data-icon={Boolean(household.icon)}
        data-coach="home-avatar"
        aria-expanded={open}
        aria-controls="home-menu-list"
        aria-label={t('homeMenu.open')}
        onClick={() => setOpen((current) => !current)}
      >
        {face}
      </button>
      <ul id="home-menu-list" className="home-menu-list" aria-label={t('homeMenu.label')} inert={!open}>
        {others.map(({ household: home }, index) => (
          <li key={home.id} className="home-menu-item" style={{ '--i': index } as CSSProperties}>
            <button
              className="home-menu-home"
              type="button"
              aria-label={home.name}
              onClick={() => {
                selectHousehold(home.id)
                setOpen(false)
              }}
            >
              <span className="avatar home-menu-bubble" data-icon={Boolean(home.icon)} aria-hidden="true">
                {home.icon || home.name.trim().charAt(0).toUpperCase()}
              </span>
              <span className="home-menu-label" aria-hidden="true">
                {home.name}
              </span>
            </button>
          </li>
        ))}
        <li className="home-menu-item home-menu-plus" style={{ '--i': others.length } as CSSProperties}>
          <button className="home-menu-home" type="button" aria-label={t('homeMenu.add')} onClick={addHome}>
            <span className="avatar home-menu-bubble" aria-hidden="true">
              <Plus size={20} />
            </span>
            {fit.plusLabel && (
              <span className="home-menu-label" aria-hidden="true">
                {t(fit.plusLabel === 'long' ? 'homeMenu.add' : 'homeMenu.addShort')}
              </span>
            )}
          </button>
        </li>
      </ul>
    </div>
  )
}
