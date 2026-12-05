import { Children, type ReactNode } from 'react'

/** Без строк пустая карточка не рисуется. */
export function SettingsGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="settings-group">
      <h2 className="overline group-label">{label}</h2>
      {Children.toArray(children).length > 0 && <div className="card list">{children}</div>}
    </section>
  )
}
