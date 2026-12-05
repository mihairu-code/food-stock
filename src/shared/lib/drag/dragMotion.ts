import { defaultDropAnimation, type DropAnimation } from '@dnd-kit/core'

const EASING = 'cubic-bezier(0.2, 0.8, 0.2, 1)'

/** Короче — строки на телефоне перескакивают, длиннее — отстают от пальца. */
export const SORT_TRANSITION = { duration: 180, easing: EASING }

/** Пока строка летит, её место пустое (dnd-kit прячет саму строку), и она встаёт в него в конце полёта. */
export const DROP_ANIMATION: DropAnimation = { ...defaultDropAnimation, duration: 180, easing: EASING }
