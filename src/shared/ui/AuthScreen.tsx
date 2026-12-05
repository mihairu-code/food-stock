import type { ReactNode } from 'react'

interface AuthScreenProps {
  title: string
  lead: ReactNode
  children: ReactNode
  showHome?: boolean
}

export function AuthScreen({ title, lead, children, showHome = true }: AuthScreenProps) {
  return (
    <main className="auth">
      {showHome && (
        <div className="auth-emoji" aria-hidden="true">
          🏠
        </div>
      )}
      <h1>{title}</h1>
      <p className="auth-lead">{lead}</p>
      {children}
    </main>
  )
}
