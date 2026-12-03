/** Час в миллисекундах — шаг часов для сроков советов. */
export const HOUR_MS = 60 * 60 * 1000
/** Сутки в миллисекундах — для сроков советов и окон. */
export const DAY_MS = 24 * HOUR_MS

/** Сравнение двух меток времени ISO для сортировки: раньше — выше. */
export const compareTimes = (a: string, b: string): number => Date.parse(a) - Date.parse(b)
