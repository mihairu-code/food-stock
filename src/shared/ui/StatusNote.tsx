import { useState, type ReactNode } from 'react'
import { useT } from '@/shared/i18n'
import { bootLoadingKind, nextLoadingKind } from '@/shared/lib/loadingKind'
import { useHoldPond } from '@/shared/lib/pond/pondHold'
import { LoadingPicture } from './LoadingPicture'

/** Как задержка в statusNote.css. */
const APPEAR_DELAY_MS = 300

interface StatusNoteProps {
  children?: ReactNode
  fullscreen?: boolean
  /** Картинка над текстом; строка появляется через 300 мс, чтобы короткая загрузка не мелькала. */
  loading?: boolean
}

export function StatusNote({ children, fullscreen = false, loading = false }: StatusNoteProps) {
  const t = useT()
  // Полноэкранная загрузка продолжает заставку из index.html той же картинкой; остальные берут случайную.
  const [kind] = useState(() => (!loading ? null : fullscreen ? bootLoadingKind() : nextLoadingKind()))
  // Если страница грузится дольше паузы, картинка уже на экране — новая пауза спрятала бы её.
  const [instant] = useState(() => fullscreen && performance.now() > APPEAR_DELAY_MS)
  // Пруд появится, когда загрузка кончится.
  useHoldPond(loading)
  return (
    <div
      className={fullscreen ? 'status-note splash' : 'status-note'}
      role="status"
      data-loading={loading}
      data-instant={instant}
    >
      {kind && <LoadingPicture kind={kind} />}
      <p>{children ?? t('common.loading')}</p>
    </div>
  )
}
