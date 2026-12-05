import type { ReactNode } from 'react'

export function Hint({ label, children }: { label: string; children: ReactNode }) {
  return (
    <aside className="hint">
      <p className="hint-label">{label}</p>
      {children}
    </aside>
  )
}
