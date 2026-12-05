import { Search, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, type KeyboardEvent, type TouchEvent as ReactTouchEvent } from 'react'
import { useT } from '@/shared/i18n'
import { closeHomeSearch, openHomeSearch, setHomeSearchQuery, useHomeSearch } from '../model/homeSearch'

const INPUT_ID = 'home-search-input'
/** Столько после нажатия на лупу клавиатура ещё выезжает и iPhone может двигать страницу. */
const KEYBOARD_SETTLE_MS = 800
/** Поле потеряло фокус без касаний и клавиш за это время — значит, нажали «Готово» над клавиатурой iPhone. */
const OUTSIDE_BLUR_MS = 400

/** iPhone прокручивает страницу к полю у нижнего края, хотя оно и так встанет над клавиатурой. Касание или ввод отменяют удержание. */
function holdPageScroll(): () => void {
  const y = window.scrollY
  const keep = () => {
    if (window.scrollY !== y) window.scrollTo(0, y)
  }
  const release = () => {
    window.clearTimeout(timer)
    window.removeEventListener('scroll', keep)
    document.removeEventListener('touchstart', release)
  }
  const timer = window.setTimeout(release, KEYBOARD_SETTLE_MS)
  window.addEventListener('scroll', keep)
  document.addEventListener('touchstart', release, { passive: true })
  return release
}

/** Фокус на лупу после закрытия возвращается только для клавиатуры: после касания на ней висела бы рамка. */
let usingPointer = true
let lastPageInteraction = 0
if (typeof document !== 'undefined') {
  const notePointer = () => {
    usingPointer = true
    lastPageInteraction = performance.now()
  }
  document.addEventListener('pointerdown', notePointer, { capture: true, passive: true })
  document.addEventListener('touchstart', notePointer, { capture: true, passive: true })
  document.addEventListener('keydown', () => {
    usingPointer = false
    lastPageInteraction = performance.now()
  }, { capture: true, passive: true })
}

/** «/» и Esc там значат своё. */
const busyWithOtherInput = (target: EventTarget | null) =>
  document.querySelector('dialog[open]') !== null ||
  (target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select')))

/**
 * Лупа у нижней панели, которая растягивается в поле. Поле лежит в разметке всегда: iPhone
 * показывает клавиатуру, только если focus() вызван в обработчике нажатия.
 */
export function HomeSearch({ available }: { available: boolean }) {
  const t = useT()
  const { open, query, restoreScroll } = useHomeSearch()
  const toggleRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const releaseScroll = useRef<() => void>(undefined)
  /** Фокус убираем мы сами — это не «Готово». */
  const blurringOurselves = useRef(false)

  /** Синхронно, в том же нажатии: иначе iPhone не откроет клавиатуру. */
  function focusWithoutScroll() {
    releaseScroll.current?.()
    releaseScroll.current = holdPageScroll()
    inputRef.current?.focus({ preventScroll: true })
  }

  function blurField() {
    blurringOurselves.current = true
    inputRef.current?.blur()
    blurringOurselves.current = false
  }

  function startSearch() {
    openHomeSearch()
    focusWithoutScroll()
  }

  // Отдай фокус iPhone — он прокрутит страницу к полю у нижнего края. Поэтому ставим сами.
  function focusOnTap(event: ReactTouchEvent<HTMLInputElement>) {
    if (!open || document.activeElement === inputRef.current) return
    event.preventDefault()
    focusWithoutScroll()
  }

  // «Готово» над клавиатурой iPhone страница не видит — только потерю фокуса без касания.
  function closeOnKeyboardDone() {
    if (!open || blurringOurselves.current || !document.hasFocus()) return
    if (performance.now() - lastPageInteraction < OUTSIDE_BLUR_MS) return
    closeHomeSearch()
  }

  function changeQuery(next: string) {
    releaseScroll.current?.()
    setHomeSearchQuery(next)
    // Результаты — сразу под шапкой, а не там, где был список до ввода.
    window.scrollTo(0, 0)
  }

  function closeOnEscape(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Escape') return
    // Иначе браузер только очистит поле type="search".
    event.preventDefault()
    closeHomeSearch()
  }

  // Закрыли поиск — список, прокрутка и фокус возвращаются до отрисовки, без кадра сверху.
  // Закрыли касанием — фокус просто уходит из поля, без рамки на лупе.
  const wasOpen = useRef(open)
  useLayoutEffect(() => {
    if (wasOpen.current && !open) {
      releaseScroll.current?.()
      if (restoreScroll !== null) {
        window.scrollTo(0, restoreScroll)
        if (usingPointer) blurField()
        else toggleRef.current?.focus({ preventScroll: true })
      }
    }
    wasOpen.current = open
  }, [open, restoreScroll])

  // «/» открывает поиск с клавиатуры компьютера, Esc закрывает, где бы ни был фокус.
  useEffect(() => {
    if (!available) return
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
      if (busyWithOtherInput(event.target)) return
      if (event.key === '/' && !open) {
        event.preventDefault()
        startSearch()
      } else if (event.key === 'Escape' && open) {
        closeHomeSearch()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [available, open])

  // Прокрутка пальцем убирает клавиатуру. Именно касание, а не scroll: iPhone сам прокручивает
  // страницу, открывая клавиатуру, и поле тут же теряло бы фокус.
  useEffect(() => {
    if (!open) return
    function blurOnListScroll(event: TouchEvent) {
      const input = inputRef.current
      if (input && document.activeElement === input && !formRef.current?.contains(event.target as Node)) {
        blurField()
      }
    }
    document.addEventListener('touchmove', blurOnListScroll, { passive: true })
    return () => document.removeEventListener('touchmove', blurOnListScroll)
  }, [open])

  return (
    <form
      ref={formRef}
      className="tab home-search"
      role="search"
      data-available={available}
      // Лупы не видно — её нет ни для пальца, ни для скринридера.
      inert={!available}
      // Отправлять нечего: «Найти» на клавиатуре телефона просто убирает её.
      onSubmit={(event) => {
        event.preventDefault()
        blurField()
      }}
    >
      <button
        ref={toggleRef}
        className="home-search-toggle"
        type="button"
        data-coach="search"
        aria-label={t('search.label')}
        aria-expanded={open}
        aria-controls={INPUT_ID}
        tabIndex={open ? -1 : 0}
        onClick={startSearch}
      >
        <Search size={24} aria-hidden="true" />
      </button>
      <input
        ref={inputRef}
        id={INPUT_ID}
        className="home-search-input"
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label={t('search.label')}
        placeholder={t('search.placeholder')}
        maxLength={80}
        tabIndex={open ? 0 : -1}
        value={query}
        onChange={(event) => changeQuery(event.target.value)}
        onKeyDown={closeOnEscape}
        onTouchEnd={focusOnTap}
        onBlur={closeOnKeyboardDone}
      />
      {open && (
        <button
          className="home-search-clear"
          type="button"
          aria-label={t('search.clear')}
          onClick={() => closeHomeSearch()}
        >
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </form>
  )
}
