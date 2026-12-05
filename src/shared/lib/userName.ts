import { readStored, writeStored } from './storage'

/** Подставляется в новые дома. */
const NAME_KEY = 'home-stock:name'

/** «Анна Петрова» → «Анна». */
export function firstName(name: string | null): string {
  return name?.trim().split(/\s+/)[0] ?? ''
}

export const savedName = (): string => readStored(NAME_KEY) ?? ''

export const saveName = (name: string): void => writeStored(NAME_KEY, name)
