import { useMutation } from '@tanstack/react-query'
import { backend, type NewFeedback } from '@/shared/api'
import { notify } from '@/shared/lib/toast'

/** Отправка отзыва. Тосты — здесь: они показываются, даже если шторку уже закрыли. */
export function useSendFeedback() {
  return useMutation({
    mutationFn: (feedback: NewFeedback) => backend.sendFeedback(feedback),
    onSuccess: (result) => notify(result === 'sent' ? 'toast.feedbackSent' : 'toast.feedbackLimit'),
    onError: () => notify('toast.feedbackError'),
  })
}
