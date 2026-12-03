import { DndContext, DragOverlay, useDraggable } from '@dnd-kit/core'
import { Plus, Trash2 } from 'lucide-react'
import { useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { HOMES_LIMIT, OWN_HOMES_LIMIT } from '@/entities/household'
import type { Household } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { DROP_ANIMATION } from '@/shared/lib/drag/dragMotion'
import { useSession } from '@/shared/session'
import { openSheet } from '@/shared/ui'
import { useCloseOnOutside } from '../lib/useCloseOnOutside'
import { useMenuFit } from '../lib/useMenuFit'
import { useHomeMenuDrag } from '../model/useHomeMenuDrag'
import { useTrashHome } from '../model/useTrashHome'
import { JoinLinkField } from './JoinLinkField'

/** Буква вместо аватарки, если её не выбрали. */
const homeFace = (home: Household) => home.icon || home.name.trim().charAt(0).toUpperCase()

/**
 * Меню домов из аватарки в шапке (решение 0027). Сверху плавно опускается вуаль цвета фона:
 * под ней прячутся заголовок, итог экрана и «Добавить», и кружки ничего не перекрывают.
 * Другие дома выезжают из аватарки влево, «+» и кнопка-ссылка — вниз под неё. Подписи —
 * только если помещаются на этом экране и не включён минималистичный вид. Нажатие на дом
 * открывает его только на этом устройстве; удержание берёт его: в ряду — переставить, на
 * аватарку, ставшую корзиной, — убрать. Своих домов три — «+» нет; всего пять — нет и
 * кнопки-ссылки. Закрывается повторным нажатием на аватарку, нажатием мимо, прокруткой
 * или свайпом экрана и Escape.
 */
export function HomeMenu({ face }: { face: ReactNode }) {
  const t = useT()
  const { household, memberships, selectHousehold } = useSession()
  const [open, setOpen] = useState(false)
  const [joinOpen, setJoinOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const avatar = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const others = memberships.filter((membership) => membership.household.id !== household.id)
  const owned = memberships.filter((membership) => membership.role === 'owner').length
  const canJoin = memberships.length < HOMES_LIMIT
  const canCreate = canJoin && owned < OWN_HOMES_LIMIT
  const fit = useMenuFit(others.length)
  const trashHome = useTrashHome()
  // Новый массив — только с новыми данными: по ссылке черновик перестановки узнаёт, что
  // порядок сохранён.
  const otherIds = useMemo(
    () => memberships.flatMap(({ household: home }) => (home.id === household.id ? [] : [home.id])),
    [memberships, household.id],
  )
  const allIds = useMemo(() => memberships.map(({ household: home }) => home.id), [memberships])
  const drag = useHomeMenuDrag({
    others: otherIds,
    all: allIds,
    avatar,
    list,
    onTrash: (householdId) => void trashHome(householdId),
  })
  const byId = new Map(others.map(({ household: home }) => [home.id, home]))
  const lifted = drag.active ? byId.get(drag.active) : undefined

  function closeMenu() {
    setOpen(false)
    setJoinOpen(false)
  }

  useCloseOnOutside(open, root, closeMenu, () => avatar.current?.focus())

  return (
    <div
      ref={root}
      className="home-menu"
      data-open={open}
      data-labels={fit.labels}
      data-dragging={drag.active !== null}
      data-zone={drag.zone ?? undefined}
      style={{ '--count': others.length } as CSSProperties}
    >
      {open && (
        <button
          className="home-menu-backdrop"
          type="button"
          tabIndex={-1}
          aria-label={t('homeMenu.close')}
          onClick={closeMenu}
        />
      )}
      <div className="home-menu-veil" aria-hidden="true">
        <span className="kicker">{t('homeMenu.label')}</span>
      </div>
      <button
        ref={avatar}
        className="avatar home-menu-avatar"
        type="button"
        data-icon={drag.active ? false : Boolean(household.icon)}
        data-coach="home-avatar"
        aria-expanded={open}
        aria-controls="home-menu-list"
        aria-label={drag.active ? t('homeMenu.trash') : t('homeMenu.open')}
        onClick={() => (open ? closeMenu() : setOpen(true))}
      >
        {drag.active ? <Trash2 size={20} aria-hidden="true" /> : face}
      </button>
      <DndContext sensors={drag.sensors} {...drag.handlers}>
        <ul ref={list} id="home-menu-list" className="home-menu-list" aria-label={t('homeMenu.label')} inert={!open}>
          {others.map(({ household: home }) => (
            <HomeBubble
              key={home.id}
              home={home}
              slot={drag.slotOf(home.id)}
              onOpen={() => {
                if (drag.justDropped()) return
                selectHousehold(home.id)
                closeMenu()
              }}
            />
          ))}
          {canCreate && (
            <li className="home-menu-item home-menu-plus" style={{ '--i': others.length } as CSSProperties}>
              <button
                className="home-menu-home"
                type="button"
                aria-label={t('homeMenu.add')}
                onClick={() => {
                  closeMenu()
                  openSheet({ type: 'new-home' })
                }}
              >
                <span className="avatar home-menu-bubble" aria-hidden="true">
                  <Plus size={20} />
                </span>
                <span className="home-menu-label" aria-hidden="true">
                  {t('homeMenu.addLabel')}
                </span>
              </button>
            </li>
          )}
          {canJoin && (
            <JoinLinkField
              index={others.length + 1}
              besidePlus={canCreate}
              expanded={joinOpen}
              onExpandedChange={setJoinOpen}
              onJoined={closeMenu}
            />
          )}
        </ul>
        <DragOverlay dropAnimation={drag.zone === 'row' ? DROP_ANIMATION : null}>
          {lifted && (
            <span className="avatar home-menu-bubble home-menu-lifted" data-icon={Boolean(lifted.icon)}>
              {homeFace(lifted)}
            </span>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  )
}

interface HomeBubbleProps {
  home: Household
  /** Место в ряду от аватарки, по которому кружок стоит сейчас. */
  slot: number
  onOpen: () => void
}

/** Кружок другого дома: нажатие открывает дом, удержание берёт его в руку. */
function HomeBubble({ home, slot, onOpen }: HomeBubbleProps) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: home.id })
  return (
    <li
      className="home-menu-item"
      data-slot={slot}
      data-lifted={isDragging}
      style={{ '--i': slot } as CSSProperties}
    >
      {/* Слушатели жеста — без атрибутов dnd-kit: с клавиатуры дома не переставляют, для
          скринридера это обычная кнопка дома. Убрать дом без мыши и пальца — в настройках. */}
      <button ref={setNodeRef} className="home-menu-home" type="button" aria-label={home.name} onClick={onOpen} {...listeners}>
        <span className="avatar home-menu-bubble" data-icon={Boolean(home.icon)} aria-hidden="true">
          {homeFace(home)}
        </span>
        <span className="home-menu-label" aria-hidden="true">
          {home.name}
        </span>
      </button>
    </li>
  )
}
