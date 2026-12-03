import { useState } from 'react'
import { rememberInviteToken } from '@/entities/invite'
import { backend } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { InstallCard } from '@/features/install-app'
import { currentInstallTarget } from '@/shared/lib/install/install'
import { notify } from '@/shared/lib/toast'
import { AuthScreen } from '@/shared/ui'

interface WelcomeProps {
  invited: boolean
  onContinue: () => void
}

/** Первое знакомство: войти через Google или начать без аккаунта, а заодно — поставить приложение. */
export function WelcomePage({ invited, onContinue }: WelcomeProps) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  // Под какое устройство показать установку; null — уже установлено, показывать нечего.
  const [install] = useState(currentInstallTarget)

  function signIn() {
    setBusy(true)
    // Приглашение из адреса должно пережить уход на страницу Google.
    rememberInviteToken()
    backend.signInWithGoogle().catch(() => {
      setBusy(false)
      notify('toast.googleError')
    })
  }

  return (
    <AuthScreen title={t('app.name')} lead={t(invited ? 'welcome.invited' : 'app.tagline')}>
      <div className="card welcome-card">
        <button className="btn" type="button" disabled={busy} onClick={signIn}>
          {t('auth.google')}
        </button>
        <p className="welcome-note">{t('welcome.googleNote')}</p>
        <button className="btn subtle" type="button" disabled={busy} onClick={onContinue}>
          {t('welcome.anon')}
        </button>
        <p className="welcome-note">{t('welcome.later')}</p>
      </div>
      {install && <InstallCard target={install} place="welcome" />}
    </AuthScreen>
  )
}
