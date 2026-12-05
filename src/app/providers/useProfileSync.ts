import { useEffect } from 'react'
import { backend, queryClient, type Membership, type User } from '@/shared/api'
import { currentDevice } from '@/shared/lib/device'
import { readStored, writeStored } from '@/shared/lib/storage'

/** Повторять тот же запрос при каждом запуске незачем. */
const SYNCED_KEY = 'home-stock:profile-synced'

/** Запрос уходит, только когда изменились пользователь, фото, устройство, имя или состав домов. */
export function useProfileSync(user: User, memberships: Membership[] | undefined, displayName: string): void {
  const homes = memberships?.map((membership) => membership.household.id).join(',') ?? ''

  useEffect(() => {
    if (!homes) return
    const device = currentDevice()
    const signature = [user.id, user.email ?? '', user.avatarUrl ?? '', device, displayName, homes].join('|')
    // Без хранилища подпись уходит при каждом запуске — не страшно.
    if (readStored(SYNCED_KEY) === signature) return
    // Отметка ставится сразу: повторный вызов эффекта не отправит второй запрос.
    writeStored(SYNCED_KEY, signature)
    backend
      .syncProfile(device, displayName)
      .then(() =>
        // Запрос меняет только строки участников — остальные данные дома перечитывать незачем.
        queryClient.invalidateQueries({
          predicate: ({ queryKey }) => queryKey[0] === 'hh' && queryKey[2] === 'members',
        }),
      )
      // Не вышло — попробуем при следующем запуске.
      .catch(() => writeStored(SYNCED_KEY, null))
  }, [user.id, user.email, user.avatarUrl, displayName, homes])
}
