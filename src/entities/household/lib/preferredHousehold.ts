import { readStored, writeStored } from '@/shared/lib/storage'

/** С него начинается следующий запуск. */
const KEY = 'home-stock:household'

export const preferredHousehold = (): string | null => readStored(KEY)

export const rememberHousehold = (householdId: string): void => writeStored(KEY, householdId)
