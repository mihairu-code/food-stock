import { Component, type ErrorInfo, type ReactNode } from 'react'
import { dropSnapshot, queryClient } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { AuthScreen, EmptyState } from '@/shared/ui'

/** Где упало: всё приложение (экран целиком) или одна вкладка (заголовок и меню живы). */
type CrashPlace = 'app' | 'tab'

interface CrashBoundaryProps {
  place: CrashPlace
  children: ReactNode
}

/**
 * Ошибка при отрисовке без границы размонтирует всё дерево React — остаётся белый экран,
 * а в приложении с экрана «Домой» его даже не обновить жестом. Граница показывает, что
 * случилось, и даёт перезагрузить приложение или сбросить снимок дома на устройстве:
 * если упало на данных из снимка (snapshot.ts), простая перезагрузка упала бы снова.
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

/** Снимок дома и кэш запросов — вход, настройки и сами данные на сервере остаются. */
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
