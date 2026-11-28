/** Подставляет vite.config.ts при сборке из package.json. */
declare const __APP_VERSION__: string

/** Версия приложения, например «1.5.0». */
export const APP_VERSION: string = __APP_VERSION__
