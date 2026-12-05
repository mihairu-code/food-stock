import { inviteLink, useCreateInvite } from '@/entities/invite'
import { openSheet } from '@/shared/ui'

export function useNewInviteLink() {
  const { mutate, isPending } = useCreateInvite()
  return {
    create: () => mutate(undefined, { onSuccess: (token) => openSheet({ type: 'invite-link', link: inviteLink(token) }) }),
    pending: isPending,
  }
}
