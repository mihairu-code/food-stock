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

/** Создаёт одноразовую ссылку; результат мутации — её токен. */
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

/** Вступление по ссылке; результат — идентификатор дома. Ошибку показывает сама форма. */
export function useJoinHousehold() {
  return useAction((token: string) => backend.joinHousehold(token, savedName()), {
    failed: null,
    refresh: 'all',
  })
}

interface JoinByLinkCallbacks {
  /** Вступили: дом уже открыт, тост показан. */
  onJoined?: () => void
  /** Не вышло — почему, словами для поля ввода. */
  onFail: (message: string) => void
}

/**
 * Вступить по вставленной ссылке — из шторки в настройках и из поля в меню домов.
 * Текст — вся ссылка или только её токен. Чужой текст, недействительная ссылка и
 * предел домов (0023) объясняются словами; удачное вступление открывает дом.
 */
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
