import type { Member } from '@/shared/api'
import type { Translate } from '@/shared/i18n'
import { localizeDevice } from '@/shared/lib/device'

const roleLabel = (member: Member, t: Translate) => t(member.role === 'owner' ? 'role.owner' : 'role.member')

/** Без имени — роль. */
export const memberLabel = (member: Member, t: Translate) => member.display_name || roleLabel(member, t)

/** У себя — почта аккаунта (её видит только сам человек), у остальных — устройство. */
export const memberIdentity = (member: Member, t: Translate, ownEmail: string | null) =>
  [roleLabel(member, t), ownEmail ?? localizeDevice(member.device, t)].filter(Boolean).join(' · ')

export const memberInitial = (member: Member) => member.display_name.charAt(0).toUpperCase()
