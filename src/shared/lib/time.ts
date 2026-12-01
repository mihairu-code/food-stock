/** Сутки в миллисекундах — для сроков советов и окон. */
export const DAY_MS = 24 * 60 * 60 * 1000

/** Сравнение двух меток времени ISO для сортировки: раньше — выше. */
export const compareTimes = (a: string, b: string): number => Date.parse(a) - Date.parse(b)
