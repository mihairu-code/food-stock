import { useMutation, type QueryKey } from '@tanstack/react-query'
import type { MessageKey } from '@/shared/i18n'
import { notify } from '@/shared/lib/toast'
import { limitMessage } from './backendError'
import { queryClient } from './queryClient'

interface ActionOptions {
  done?: MessageKey
  /** null — об ошибке сообщает вызывающий код. */
  failed?: MessageKey | null
  refresh?: QueryKey | 'all'
}

/** Разовое действие без оптимистичного обновления. Тосты срабатывают, даже если шторка уже закрыта. */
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
