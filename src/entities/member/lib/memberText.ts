import type { Member } from '@/shared/api'
import type { Translate } from '@/shared/i18n'
import { localizeDevice } from '@/shared/lib/device'

const roleLabel = (member: Member, t: Translate) => t(member.role === 'owner' ? 'role.owner' : 'role.member')

/** Имя участника, а если он его не задал — роль. */
export const memberLabel = (member: Member, t: Translate) => member.display_name || roleLabel(member, t)

/**
 * Что отличает участника от остальных: у себя — почта аккаунта (её видит только сам
 * человек, решение 0026), у остальных — устройство.
 */
export const memberIdentity = (member: Member, t: Translate, ownEmail: string | null) =>
  [roleLabel(member, t), ownEmail ?? localizeDevice(member.device, t)].filter(Boolean).join(' · ')

/** Первая буква имени для аватара. */
export const memberInitial = (member: Member) => member.display_name.charAt(0).toUpperCase()
