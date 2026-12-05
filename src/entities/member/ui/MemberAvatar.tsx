import { useState } from 'react'
import type { Member } from '@/shared/api'
import { memberInitial } from '../lib/memberText'

/** Фото из Google, а без него или если оно не загрузилось — первая буква имени. */
export function MemberAvatar({ member }: { member: Member }) {
  const [failed, setFailed] = useState(false)

  if (member.avatar_url && !failed) {
    return (
      <img
        className="avatar small"
        src={member.avatar_url}
        alt=""
        // Сервер с фотографиями отказывает запросам, которые раскрывают адрес приложения.
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
      />
    )
  }

  return (
    <span className="avatar small" aria-hidden="true">
      {memberInitial(member) || '•'}
    </span>
  )
}
