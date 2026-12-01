import { X } from 'lucide-react'
import { useInvites, useRevokeInvite } from '@/entities/invite'
import { MemberAvatar, memberIdentity, memberLabel, useMembers, useRemoveMember } from '@/entities/member'
import { useNewInviteLink } from '@/features/invite-member'
import type { Member } from '@/shared/api'
import { useLang, useT } from '@/shared/i18n'
import { useSession } from '@/shared/session'
import { openSheet, SettingRow } from '@/shared/ui'

/**
 * Участники дома и действующие ссылки-приглашения — строки блока «Дом и участники»;
 * приглашает и удаляет владелец.
 */
export function MemberRows() {
  const t = useT()
  const { lang } = useLang()
  const { role, user, household } = useSession()
  const members = useMembers().data ?? []
  const invites = useInvites().data ?? []
  const newLink = useNewInviteLink()
  const removeMember = useRemoveMember()
  const revokeInvite = useRevokeInvite()
  const isOwner = role === 'owner'

  function confirmRemoval(member: Member, label: string) {
    openSheet({
      type: 'confirm',
      title: t('confirm.removeMemberTitle'),
      description: t('confirm.removeMemberText', { name: label, home: household.name }),
      confirmLabel: t('common.delete'),
      onConfirm: () => removeMember.mutate(member.user_id),
    })
  }

  return (
    <>
      {members.map((member) => {
        const label = memberLabel(member, t)
        const isMe = member.user_id === user.id
        return (
          <SettingRow
            key={member.user_id}
            leading={<MemberAvatar member={member} />}
            title={isMe ? `${label} ${t('settings.you')}` : label}
            meta={memberIdentity(member, t, isMe ? user.email : null)}
            trailing={
              isOwner &&
              member.role !== 'owner' && (
                <button
                  className="icon-btn"
                  type="button"
                  aria-label={t('settings.removeMemberAria', { name: label })}
                  onClick={() => confirmRemoval(member, label)}
                >
                  <X size={18} />
                </button>
              )
            }
          />
        )
      })}
      {/* Действующая ссылка-приглашение: до какого числа работает и кнопка отзыва. */}
      {invites.map((invite) => {
        const date = new Date(invite.expires_at).toLocaleDateString(lang, { day: 'numeric', month: 'long' })
        return (
          <SettingRow
            key={invite.id}
            leading={<span className="avatar small pending" aria-hidden="true">🔗</span>}
            title={t('invite.title')}
            meta={t('invite.rowMeta', { date })}
            trailing={
              isOwner && (
                <button
                  className="icon-btn"
                  type="button"
                  aria-label={t('invite.revokeAria', { date })}
                  onClick={() => revokeInvite.mutate(invite.id)}
                >
                  <X size={18} />
                </button>
              )
            }
          />
        )
      })}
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
