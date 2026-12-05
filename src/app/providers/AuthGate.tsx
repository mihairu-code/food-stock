import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { readInviteToken } from '@/entities/invite'
import { WelcomePage } from '@/pages/welcome'
import { backend, dropSnapshot, openSnapshot, queryClient, type User } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { notify } from '@/shared/lib/toast'
import { Notice, StatusNote } from '@/shared/ui'

type AuthState =
  | { status: 'loading' }
  | { status: 'error'; detail: string }
  | { status: 'welcome' }
  | { status: 'ready'; user: User }

const sameUser = (a: User, b: User) =>
  a.id === b.id && a.isAnonymous === b.isAnonymous && a.email === b.email && a.avatarUrl === b.avatarUrl

/** Есть сессия — берём её; иначе вход через Google или без аккаунта. Без Google на сервере анонимный создаётся сразу. */
export function AuthGate({ children }: { children: (user: User) => ReactNode }) {
  const t = useT()
  const [state, setState] = useState<AuthState>({ status: 'loading' })
  const lastUserId = useRef<string | null>(null)
  const mounted = useRef(true)
  const [invited] = useState(() => backend.mode === 'supabase' && readInviteToken() !== null)

  const acceptUser = useCallback((user: User) => {
    if (!mounted.current) return
    if (lastUserId.current !== user.id) {
      // Приватные данные не должны пережить смену пользователя.
      if (lastUserId.current !== null) queryClient.clear()
      if (backend.mode === 'supabase') openSnapshot(user.id)
      lastUserId.current = user.id
    }
    setState((current) =>
      current.status === 'ready' && sameUser(current.user, user) ? current : { status: 'ready', user },
    )
  }, [])

  const showStartError = useCallback((error: unknown) => {
    if (!mounted.current) return
    setState({ status: 'error', detail: error instanceof Error ? error.message : String(error) })
  }, [])

  // Пользователя запрашивают с нескольких сторон сразу; применяется ответ только последнего
  // запроса, иначе опоздавший старый вернул бы, например, приветствие после входа.
  const lastRequest = useRef(0)
  const startRequest = useCallback(() => {
    const request = ++lastRequest.current
    return () => mounted.current && request === lastRequest.current
  }, [])

  const resolveUser = useCallback(() => {
    const isCurrent = startRequest()
    const accept = (user: User) => {
      if (isCurrent()) acceptUser(user)
    }
    backend
      .currentUser()
      .then(async (user) => {
        if (user) return accept(user)
        // Это нужно знать только новому человеку: с сессией лишнего запроса при запуске нет.
        if (!(await backend.googleAvailable())) {
          if (isCurrent()) accept(await backend.continueAnonymously())
          return
        }
        if (!isCurrent()) return
        queryClient.clear()
        dropSnapshot()
        lastUserId.current = null
        setState({ status: 'welcome' })
      })
      .catch((error: unknown) => {
        if (isCurrent()) showStartError(error)
      })
  }, [startRequest, acceptUser, showStartError])

  useEffect(() => {
    mounted.current = true

    // Google вернул ошибку (например, окно входа закрыли) — убираем её из адреса.
    const params = new URLSearchParams(window.location.search)
    if (params.has('error') || params.has('error_code')) {
      notify('toast.googleFailed')
      window.history.replaceState(null, '', window.location.pathname + window.location.hash)
    }

    resolveUser()
    const unsubscribe = backend.onAuthChange(resolveUser)
    return () => {
      mounted.current = false
      unsubscribe()
    }
  }, [resolveUser])

  function retryStart(action: () => void) {
    setState({ status: 'loading' })
    action()
  }

  if (state.status === 'loading') return <StatusNote fullscreen loading />
  if (state.status === 'welcome') {
    return (
      <WelcomePage
        invited={invited}
        onContinue={() =>
          retryStart(() => {
            // Ответы запросов, начатых до нажатия, уже не нужны.
            startRequest()
            backend.continueAnonymously().then(acceptUser, showStartError)
          })
        }
      />
    )
  }
  if (state.status === 'error') {
    return (
      <Notice title={t('start.errorTitle')} actionLabel={t('common.retry')} onAction={() => retryStart(resolveUser)}>
        {t('common.checkConnection')}
        <small className="notice-detail">{state.detail}</small>
      </Notice>
    )
  }
  return children(state.user)
}
