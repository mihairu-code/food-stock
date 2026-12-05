import { useQuery } from '@tanstack/react-query'
import { clearLastHomeLeft } from '@/entities/household'
import { backend, qk, useAction } from '@/shared/api'
import { saveMergeTicket } from '@/shared/lib/mergeTicket'
import { forgetPersonOnDevice } from '@/shared/lib/personOnDevice'
import { useSession } from '@/shared/session'

export function useGoogleAvailable(): boolean {
  const google = useQuery({
    queryKey: qk.googleAvailable,
    queryFn: () => backend.googleAvailable(),
    staleTime: Infinity,
  })
  return google.data === true
}

/** Билет помечает анонимного пользователя: после входа всё, что он завёл, перейдёт в аккаунт. */
export function useGoogleSignIn() {
  const userId = useSession().user.id
  return useAction(
    async () => {
      saveMergeTicket({ token: await backend.createMergeTicket(), userId })
      await backend.signInWithGoogle()
    },
    { failed: 'toast.googleError' },
  )
}

/** На общем устройстве после выхода не остаётся ни почты, ни имени, ни домов человека. */
export function useSignOut() {
  return useAction(async () => {
    await backend.signOut()
    forgetPersonOnDevice()
    // Ключ стёрт выше, а отметку в памяти снимаем сами: следующему человеку — обычный первый дом.
    clearLastHomeLeft()
  })
}

/** На устройстве после удаления тоже ничего не остаётся. */
export function useDeleteAccount() {
  return useAction(
    async () => {
      await backend.deleteMyAccount()
      forgetPersonOnDevice()
      clearLastHomeLeft()
    },
    { done: 'toast.accountDeleted' },
  )
}

export function useResetLocalData() {
  return useAction(async () => backend.resetLocalData?.(), {
    done: 'toast.demoRestored',
    failed: null,
    refresh: 'all',
  })
}
