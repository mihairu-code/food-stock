import { Component, type ErrorInfo, type ReactNode } from 'react'
import { dropSnapshot, queryClient } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { AuthScreen, EmptyState } from '@/shared/ui'

type CrashPlace = 'app' | 'tab'

interface CrashBoundaryProps {
  place: CrashPlace
  children: ReactNode
}

/**
 * Без границы ошибка отрисовки оставляет белый экран, который в приложении с экрана «Домой»
 * даже не обновить. Сброс снимка — на случай, если упало на данных из него (snapshot.ts).
 */
export class CrashBoundary extends Component<CrashBoundaryProps, { error: Error | null }> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: unknown): { error: Error } {
    return { error: error instanceof Error ? error : new Error(String(error)) }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(error, info.componentStack)
  }

  render() {
    const { error } = this.state
    return error ? <CrashScreen place={this.props.place} error={error} /> : this.props.children
  }
}

function reloadApp(): void {
  window.location.reload()
}

/** Вход, настройки и данные на сервере остаются. */
function resetDeviceData(): void {
  dropSnapshot()
  queryClient.clear()
  window.location.reload()
}

export function CrashScreen({ place, error }: { place: CrashPlace; error: Error }) {
  const t = useT()
  const actions = (
    <>
      <button className="btn" type="button" onClick={reloadApp}>
        {t('crash.reload')}
      </button>
      <button className="btn subtle" type="button" onClick={resetDeviceData}>
        {t('crash.reset')}
      </button>
      <small className="notice-detail">{error.message}</small>
    </>
  )

  if (place === 'tab') {
    return (
      <EmptyState emoji="🧯" title={t('crash.tabTitle')} text={t('crash.text')}>
        {actions}
      </EmptyState>
    )
  }
  return (
    <AuthScreen title={t('crash.title')} lead={t('crash.text')}>
      {actions}
    </AuthScreen>
  )
}
