/**
 * localStorage, который не роняет приложение: в приватном режиме, при запрете хранилища
 * для сайта или при переполнении он бросает исключение. Тогда чтение даёт null, а запись
 * ничего не делает — приложение работает дальше и просто не помнит выбор после перезагрузки.
 */

export function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/** Разобранный JSON; без записи, с битой записью или без хранилища — null. */
export function readStoredJson(key: string): unknown {
  const raw = readStored(key)
  if (raw === null) return null
  try {
    return JSON.parse(raw) as unknown
  } catch {
    return null
  }
}

/** Записать значение; null — стереть ключ. */
export function writeStored(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // хранилище недоступно или переполнено — значение действует до перезагрузки
  }
}
