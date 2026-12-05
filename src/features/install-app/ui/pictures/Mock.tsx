import type { ReactNode } from 'react'

/** Картинка дублирует текст шага, поэтому скрыта от скринридера. */
export function Mock({ place, children }: { place: 'top' | 'bottom' | 'center'; children: ReactNode }) {
  return (
    <div className={`mock mock-${place}`} aria-hidden="true">
      {children}
    </div>
  )
}
