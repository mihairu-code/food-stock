import type { ReactNode } from 'react'

export function Hint({ label, children }: { label: string; children: ReactNode }) {
  return (
    <aside className="hint">
      <p className="overline">{label}</p>
      {children}
    </aside>
  )
}
