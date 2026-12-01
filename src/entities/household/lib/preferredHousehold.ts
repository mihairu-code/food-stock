import { readStored, writeStored } from '@/shared/lib/storage'

/** Дом, открытый на этом устройстве последним: с него приложение начинает следующий запуск. */
const KEY = 'home-stock:household'

export const preferredHousehold = (): string | null => readStored(KEY)

/** Без хранилища следующий запуск начнётся с первого дома. */
export const rememberHousehold = (householdId: string): void => writeStored(KEY, householdId)
