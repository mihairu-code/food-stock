import { useQuery } from '@tanstack/react-query'
import { clearLastHomeLeft } from '@/entities/household'
import { backend, qk, useAction } from '@/shared/api'
import { saveMergeTicket } from '@/shared/lib/mergeTicket'
import { forgetPersonOnDevice } from '@/shared/lib/personOnDevice'
import { useSession } from '@/shared/session'

/** Настроен ли на сервере вход через Google. */
export function useGoogleAvailable(): boolean {
  const google = useQuery({
    queryKey: qk.googleAvailable,
    queryFn: () => backend.googleAvailable(),
    staleTime: Infinity,
  })
  return google.data === true
}

/**
 * Вход через Google с этого устройства. Билет помечает анонимного пользователя:
 * после входа всё, что он успел завести, перейдёт в аккаунт.
 */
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

/** Выход: на общем устройстве после него не остаётся ни почты, ни имени, ни домов человека. */
export function useSignOut() {
  return useAction(async () => {
    await backend.signOut()
    forgetPersonOnDevice()
    // Ключ стёрт выше, а отметку в памяти снимаем сами: следующему человеку — обычный первый дом.
    clearLastHomeLeft()
  })
}

/** Удаление аккаунта и данных (решение 0026): на устройстве после него тоже ничего не остаётся. */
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

/** Только демо-режим: вернуть данные к исходным. */
export function useResetLocalData() {
  return useAction(async () => backend.resetLocalData?.(), {
    done: 'toast.demoRestored',
    failed: null,
    refresh: 'all',
  })
}
