/** Подставляет vite.config.ts при сборке из package.json. */
declare const __APP_VERSION__: string

export const APP_VERSION: string = __APP_VERSION__
