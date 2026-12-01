import { readStored, writeStored } from './storage'

/** Имя пользователя помнится на устройстве, чтобы подставлять его в новые дома. */
const NAME_KEY = 'home-stock:name'

/** Имя без фамилии: «Анна Петрова» → «Анна». */
export function firstName(name: string | null): string {
  return name?.trim().split(/\s+/)[0] ?? ''
}

export const savedName = (): string => readStored(NAME_KEY) ?? ''

/** Без хранилища имя всё равно записано в дом — на устройстве его просто не будет. */
export const saveName = (name: string): void => writeStored(NAME_KEY, name)
