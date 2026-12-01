import { useInvites } from '@/entities/invite'
import { useMembers } from '@/entities/member'
import { useNewInviteLink } from '@/features/invite-member'
import { useT } from '@/shared/i18n'
import { useSession } from '@/shared/session'
import { SettingRow } from '@/shared/ui'
import { InviteRow } from './InviteRow'
import { MemberRow } from './MemberRow'

/**
 * Участники дома и действующие ссылки-приглашения — строки блока «Дом и участники»;
 * приглашает и удаляет владелец.
 */
export function MemberRows() {
  const t = useT()
  const { role } = useSession()
  const members = useMembers().data ?? []
  const invites = useInvites().data ?? []
  const newLink = useNewInviteLink()
  const isOwner = role === 'owner'

  return (
    <>
      {members.map((member) => (
        <MemberRow key={member.user_id} member={member} removable={isOwner && member.role !== 'owner'} />
      ))}
      {invites.map((invite) => (
        <InviteRow key={invite.id} invite={invite} revocable={isOwner} />
      ))}
      {isOwner && (
        <SettingRow
          title={t('invite.create')}
          meta={t('invite.createMeta')}
          disabled={newLink.pending}
          onClick={newLink.create}
        />
      )}
    </>
  )
}
