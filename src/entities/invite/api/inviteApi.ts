import { useQuery } from '@tanstack/react-query'
import { backend, invitesQuery, limitMessage, qk, useAction } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { notify } from '@/shared/lib/toast'
import { savedName } from '@/shared/lib/userName'
import { useHouseholdId, useSelectHousehold } from '@/shared/session'
import { parseInviteToken } from '../lib/inviteToken'

export function useInvites() {
  return useQuery(invitesQuery(useHouseholdId()))
}

/** Результат — токен. */
export function useCreateInvite() {
  const householdId = useHouseholdId()
  return useAction(() => backend.createInvite(householdId), {
    failed: 'toast.linkError',
    refresh: qk.invites(householdId),
  })
}

export function useRevokeInvite() {
  const householdId = useHouseholdId()
  return useAction((inviteId: string) => backend.deleteInvite(inviteId), {
    done: 'toast.linkRevoked',
    refresh: qk.invites(householdId),
  })
}

/** Ошибку показывает сама форма. */
function useJoinHousehold() {
  return useAction((token: string) => backend.joinHousehold(token, savedName()), {
    failed: null,
    refresh: 'all',
  })
}

interface JoinByLinkCallbacks {
  /** Дом уже открыт, тост показан. */
  onJoined?: () => void
  /** Почему не вышло — словами для поля ввода. */
  onFail: (message: string) => void
}

/** Текст — вся ссылка или только токен. Чужой текст, недействительная ссылка и предел домов объясняются словами. */
export function useJoinByLink() {
  const t = useT()
  const selectHousehold = useSelectHousehold()
  const join = useJoinHousehold()

  function joinByLink(text: string, { onJoined, onFail }: JoinByLinkCallbacks) {
    const token = parseInviteToken(text)
    if (!token) {
      onFail(t('join.notLink'))
      return
    }
    join.mutate(token, {
      // К этому моменту список домов уже перечитан.
      onSuccess: (householdId) => {
        selectHousehold(householdId)
        notify('toast.joined')
        onJoined?.()
      },
      onError: (error) => {
        const limit = limitMessage(error)
        onFail(limit ? t(limit.key, limit.params) : t('join.invalid'))
      },
    })
  }

  return { joinByLink, joining: join.isPending }
}
