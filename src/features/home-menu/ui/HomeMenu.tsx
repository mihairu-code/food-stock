import { Plus } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { OWN_HOMES_LIMIT } from '@/entities/household'
import { useT } from '@/shared/i18n'
import { notify } from '@/shared/lib/toast'
import { useSession } from '@/shared/session'
import { openSheet } from '@/shared/ui'

/**
 * Меню домов из аватарки в шапке (решение 0027). Кружки других домов выезжают вправо,
 * кружок «+» — вниз под аватарку, а если других домов нет — тоже вправо. Нажатие на дом
 * открывает его только на этом устройстве: это не выход из дома. Закрывается повторным
 * нажатием на аватарку, нажатием мимо меню и Escape.
 */
export function HomeMenu({ face }: { face: ReactNode }) {
  const t = useT()
  const { household, memberships, selectHousehold } = useSession()
  const [open, setOpen] = useState(false)
  const avatar = useRef<HTMLButtonElement>(null)
  const others = memberships.filter((membership) => membership.household.id !== household.id)
  const owned = memberships.filter((membership) => membership.role === 'owner').length

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      avatar.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  function addHome() {
    setOpen(false)
    // Предел своих домов известен заранее (0017): спрашивать базу, чтобы услышать отказ, незачем.
    if (owned >= OWN_HOMES_LIMIT) notify('limit.households', { count: OWN_HOMES_LIMIT })
    else openSheet({ type: 'new-home' })
  }

  return (
    <div
      className="home-menu"
      data-open={open}
      data-down={others.length > 0}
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
              onClick={() => {
                selectHousehold(home.id)
                setOpen(false)
              }}
            >
              <span className="avatar home-menu-bubble" data-icon={Boolean(home.icon)} aria-hidden="true">
                {home.icon || home.name.trim().charAt(0).toUpperCase()}
              </span>
              <span className="home-menu-label">{home.name}</span>
            </button>
          </li>
        ))}
        <li className="home-menu-item home-menu-plus" style={{ '--i': others.length } as CSSProperties}>
          <button className="avatar home-menu-bubble" type="button" aria-label={t('homeMenu.add')} onClick={addHome}>
            <Plus size={20} aria-hidden="true" />
          </button>
        </li>
      </ul>
    </div>
  )
}
