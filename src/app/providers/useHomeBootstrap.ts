import { useEffect, useRef, useState } from 'react'
import { isLastHomeLeft } from '@/entities/household'
import { clearInviteToken, onInviteLinkOpened, readInviteToken } from '@/entities/invite'
import { backend, limitMessage, queryClient } from '@/shared/api'
import { translate } from '@/shared/i18n'
import { notify } from '@/shared/lib/toast'

type Bootstrap = 'idle' | 'joining' | 'creating' | 'join-failed' | 'create-failed'

interface BootstrapInput {
  /** Список домов получен с сервера (снимок прошлого запуска не считается). */
  ready: boolean
  hasHome: boolean
  displayName: string
  /** Дом, в который человек вступил или который для него создан. */
  onHome: (householdId: string) => void
  /** Домов не осталось не по решению владельца: не создавать пустой, а спросить. */
  lastHomeLeft: boolean
}

/**
 * Первые шаги в приложении: при запуске по ссылке-приглашению вступаем в чужой дом;
 * если домов у пользователя нет вовсе — создаём ему первый. Исключение — человек ушёл
 * из единственного дома или его оттуда убрали (`lastHomeLeft`): тогда дом не создаётся,
 * `askForHome` — и HouseholdGate показывает экран «Домов пока нет».
 */
export function useHomeBootstrap({ ready, hasHome, displayName, onHome, lastHomeLeft }: BootstrapInput) {
  const [inviteToken, setInviteToken] = useState(() =>
    backend.mode === 'supabase' ? readInviteToken() : null,
  )
  const [status, setStatus] = useState<Bootstrap>('idle')
  // Ref, а не состояние: двойной вызов эффекта в StrictMode не должен создать два дома.
  const busy = useRef(false)

  // Человек уже в приложении и открыл ссылку-приглашение в этой же вкладке.
  useEffect(() => (backend.mode === 'supabase' ? onInviteLinkOpened(setInviteToken) : undefined), [])

  useEffect(() => {
    if (!ready || busy.current) return

    async function runBootstrapStep(step: 'joining' | 'creating', action: () => Promise<string>) {
      busy.current = true
      setStatus(step)
      try {
        onHome(await action())
        if (step === 'joining') notify('toast.joined')
        await queryClient.invalidateQueries()
        setStatus('idle')
      } catch (error) {
        // В пятый дом вступить можно, в шестой — нет (0023): человек остаётся в своих домах,
        // а предел объясняет тост, а не экран «Ссылка не сработала».
        const limit = step === 'joining' ? limitMessage(error) : null
        if (limit) {
          notify(limit.key, limit.params)
          setStatus('idle')
        } else {
          setStatus(step === 'joining' ? 'join-failed' : 'create-failed')
        }
      } finally {
        if (step === 'joining') {
          clearInviteToken()
          setInviteToken(null)
        }
        busy.current = false
      }
    }

    if (inviteToken) {
      void runBootstrapStep('joining', () => backend.joinHousehold(inviteToken, displayName))
    } else if (!hasHome && status === 'idle' && !isLastHomeLeft()) {
      void runBootstrapStep('creating', () => backend.createHousehold(translate('home.defaultName'), displayName))
    }
  }, [ready, hasHome, inviteToken, status, displayName, onHome, lastHomeLeft])

  return {
    status,
    joining: inviteToken !== null || status === 'joining',
    /** Показать экран «Домов пока нет» вместо нового пустого дома. */
    askForHome: ready && !hasHome && lastHomeLeft && status === 'idle',
    /** После ошибки: попробовать снова или продолжить без вступления. */
    reset: () => setStatus('idle'),
  }
}
