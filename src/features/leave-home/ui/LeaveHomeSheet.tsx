import { useState } from 'react'
import { leaveHomeText, useLeaveHousehold } from '@/entities/household'
import { MemberAvatar, memberLabel, nextOwner, useMembers } from '@/entities/member'
import type { Household } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { useSession } from '@/shared/session'
import { closeSheet, FormSheet } from '@/shared/ui'

/**
 * Владелец покидает общий дом и сам выбирает, кто станет владельцем (решение 0027).
 * Заранее выбран тот, кто в доме дольше всех, — его назначила бы и база без выбора.
 * `home` — дом из меню домов; по умолчанию открытый.
 */
export function LeaveHomeSheet({ home }: { home?: Household }) {
  const t = useT()
  const { user, household: current, memberships } = useSession()
  const household = home ?? current
  const members = useMembers(household.id).data ?? []
  const leave = useLeaveHousehold()
  const longest = nextOwner(members, user.id)
  const [picked, setPicked] = useState<string | null>(null)
  const heir = picked ?? longest?.user_id ?? null
  const others = members.filter((member) => member.user_id !== user.id)
  const text = leaveHomeText(t, household.name, memberships.length === 1)

  return (
    <FormSheet
      title={text.title}
      description={text.description}
      submitLabel={text.confirmLabel}
      danger
      disabled={!heir || leave.isPending}
      onSubmit={() => {
        if (!heir) return
        leave.mutate({ home: household, heirId: heir })
        closeSheet()
      }}
    >
      <fieldset className="heir-list">
        <legend>{t('leave.heirLabel')}</legend>
        {others.map((member) => (
          <label className="heir-option" key={member.user_id}>
            <input
              type="radio"
              name="heir"
              value={member.user_id}
              checked={member.user_id === heir}
              onChange={() => setPicked(member.user_id)}
            />
            <MemberAvatar member={member} />
            <span className="heir-text">
              <span>{memberLabel(member, t)}</span>
              {member.user_id === longest?.user_id && <span className="heir-note">{t('leave.longest')}</span>}
            </span>
          </label>
        ))}
      </fieldset>
    </FormSheet>
  )
}
