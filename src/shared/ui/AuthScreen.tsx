import type { ReactNode } from 'react'

interface AuthScreenProps {
  title: string
  lead: ReactNode
  children: ReactNode
  /** Домик над заголовком; без него — когда дома как раз нет. */
  showHome?: boolean
}

/** Экран на весь экран до входа в дом: домик, заголовок, пояснение и содержимое под ними. */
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
