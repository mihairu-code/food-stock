import { ArrowRight, Link2, X } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { useJoinByLink } from '@/entities/invite'
import { useT } from '@/shared/i18n'
import { longestFittingText } from '../lib/longestFittingText'

interface JoinLinkFieldProps {
  /** Место в анимации меню: после «+». */
  index: number
  /** Слева от «+»; без «+» кнопка встаёт на его место. */
  besidePlus: boolean
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  /** Вступили: дом открыт, меню пора закрыть. */
  onJoined: () => void
}

/**
 * Кнопка-ссылка в меню домов: круглая, как «+», растягивается влево в поле «Присоединиться
 * по ссылке» — как лупа поиска. Пока поле пустое, круглая кнопка в нём сворачивает его
 * обратно (×), с текстом — отправляет (→). Escape и уход из пустого поля тоже сворачивают;
 * меню при этом остаётся открытым.
 *
 * Поле лежит в разметке всегда: iPhone показывает клавиатуру, только если focus() вызван
 * прямо в обработчике нажатия, а скрытое через display или visibility поле сфокусировать
 * нельзя. Его строка сразу полной ширины, видимую часть открывает обёртка, — так подсказку
 * под ширину можно подобрать до того, как поле растянулось.
 */
export function JoinLinkField({ index, besidePlus, expanded, onExpandedChange, onJoined }: JoinLinkFieldProps) {
  const t = useT()
  const { joinByLink, joining } = useJoinByLink()
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [placeholder, setPlaceholder] = useState(() => t('homeMenu.joinShort'))
  const long = t('join.title')
  const short = t('homeMenu.joinShort')
  const tiny = t('homeMenu.joinTiny')

  // Подсказка — самая длинная, что помещается целиком: на узком экране или с крупным шрифтом
  // «Присоединиться по ссылке» обрезалась бы.
  useLayoutEffect(() => {
    const input = inputRef.current
    if (!input) return
    const fit = () => {
      const style = getComputedStyle(input)
      const width = input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      // Свойство font в Firefox бывает пустым — шрифт собираем из частей.
      const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      setPlaceholder(longestFittingText([long, short, tiny], width, font))
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(input)
    return () => observer.disconnect()
  }, [long, short, tiny])

  function expand() {
    onExpandedChange(true)
    // Синхронно, в том же нажатии: иначе iPhone не откроет клавиатуру.
    inputRef.current?.focus({ preventScroll: true })
  }

  function collapse() {
    setText('')
    setError('')
    onExpandedChange(false)
  }

  function submit() {
    if (!text.trim() || joining) return
    joinByLink(text, {
      onJoined: () => {
        collapse()
        onJoined()
      },
      onFail: (message) => {
        setError(message)
        inputRef.current?.select()
      },
    })
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Escape') return
    // Escape сворачивает поле, а не меню: дальше по документу событие не идёт.
    event.stopPropagation()
    collapse()
  }

  const filled = text.trim() !== ''

  return (
    <li
      className="home-menu-item home-menu-join"
      data-expanded={expanded}
      data-beside-plus={besidePlus}
      style={{ '--i': index } as CSSProperties}
    >
      <form
        className="home-menu-join-field"
        aria-hidden={!expanded}
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <span className="home-menu-join-row">
          <input
            ref={inputRef}
            className="home-menu-join-input"
            type="text"
            inputMode="url"
            enterKeyHint="go"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            tabIndex={expanded ? 0 : -1}
            aria-label={long}
            aria-invalid={error !== ''}
            aria-describedby={error ? 'home-menu-join-error' : undefined}
            placeholder={placeholder}
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              setError('')
            }}
            onKeyDown={onKeyDown}
            onBlur={() => {
              if (!filled) collapse()
            }}
          />
          <button
            className="home-menu-join-action"
            type={filled ? 'submit' : 'button'}
            tabIndex={expanded ? 0 : -1}
            aria-label={filled ? t('join.submit') : t('homeMenu.joinCollapse')}
            disabled={joining}
            // Нажатие на кнопку не должно сначала увести фокус из поля и свернуть его.
            onMouseDown={(event) => event.preventDefault()}
            onClick={filled ? undefined : collapse}
          >
            {filled ? <ArrowRight size={18} /> : <X size={18} />}
          </button>
        </span>
      </form>
      <button
        className="home-menu-home home-menu-join-toggle"
        type="button"
        aria-label={long}
        aria-expanded={expanded}
        tabIndex={expanded ? -1 : 0}
        onClick={expand}
      >
        <span className="avatar home-menu-bubble" aria-hidden="true">
          <Link2 size={20} />
        </span>
        <span className="home-menu-label" aria-hidden="true">
          {t('homeMenu.joinLabel')}
        </span>
      </button>
      {error && (
        <p id="home-menu-join-error" className="home-menu-join-error" role="alert">
          {error}
        </p>
      )}
    </li>
  )
}
