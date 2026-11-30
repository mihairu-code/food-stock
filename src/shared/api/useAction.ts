import { useMutation, type QueryKey } from '@tanstack/react-query'
import type { MessageKey } from '@/shared/i18n'
import { notify } from '@/shared/lib/toast'
import { limitMessage } from './backendError'
import { queryClient } from './queryClient'

interface ActionOptions {
  /** Тост об успехе. */
  done?: MessageKey
  /** Тост об ошибке; null — вызывающий код сообщает об ошибке сам. */
  failed?: MessageKey | null
  /** Что перечитать, когда действие завершилось: ключ кэша или 'all' — всё. */
  refresh?: QueryKey | 'all'
}

/**
 * Разовое действие без оптимистичного обновления: приглашения, участники, аккаунт.
 * Тосты и перечитывание описываются здесь же, поэтому экрану остаётся вызвать mutate.
 * Они срабатывают, даже если компонент (шторка) к ответу сервера уже закрыт.
 */
export function useAction<V = void, R = unknown>(
  run: (variables: V) => Promise<R>,
  { done, failed = 'common.actionError', refresh }: ActionOptions = {},
) {
  return useMutation({
    mutationFn: run,
    onSuccess: () => {
      if (done) notify(done)
    },
    onError: (error) => {
      if (!failed) return
      // Предел дома (0017) объясняется словами, а не «не удалось».
      const limit = limitMessage(error)
      if (limit) notify(limit.key, limit.params)
      else notify(failed)
    },
    onSettled: () => {
      if (refresh) return queryClient.invalidateQueries(refresh === 'all' ? undefined : { queryKey: refresh })
    },
  })
}
