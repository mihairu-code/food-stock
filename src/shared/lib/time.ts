export const HOUR_MS = 60 * 60 * 1000
export const DAY_MS = 24 * HOUR_MS

/** Раньше — выше. */
export const compareTimes = (a: string, b: string): number => Date.parse(a) - Date.parse(b)
