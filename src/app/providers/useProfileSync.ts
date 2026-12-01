import { useEffect } from 'react'
import { backend, queryClient, type Membership, type User } from '@/shared/api'
import { currentDevice } from '@/shared/lib/device'
import { readStored, writeStored } from '@/shared/lib/storage'

/** Что уже записано на сервер с этого устройства: повторять тот же запрос при каждом запуске незачем. */
const SYNCED_KEY = 'home-stock:profile-synced'

/**
 * Подпись устройства, почта и фото аккаунта — чтобы в списке участников было видно,
 * кто есть кто. Запрос уходит, только когда что-то изменилось: пользователь, его фото,
 * устройство, имя или состав его домов.
 */
export function useProfileSync(user: User, memberships: Membership[] | undefined, displayName: string): void {
  const homes = memberships?.map((membership) => membership.household.id).join(',') ?? ''

  useEffect(() => {
    if (!homes) return
    const device = currentDevice()
    const signature = [user.id, user.email ?? '', user.avatarUrl ?? '', device, displayName, homes].join('|')
    // Без хранилища подпись отправляется при каждом запуске — это не страшно.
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
      // Подпись — удобство, а не необходимость; попробуем при следующем запуске.
      .catch(() => writeStored(SYNCED_KEY, null))
  }, [user.id, user.email, user.avatarUrl, displayName, homes])
}
