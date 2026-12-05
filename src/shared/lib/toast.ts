import { translate, type MessageKey, type Params } from '@/shared/i18n'
import { createStore, useStore } from './store'

const VISIBLE_MS = 2400
export const ACTION_TOAST_MS = 5000

export interface ToastAction {
  label: string
  run: () => void
}

interface ToastMessage {
  text: string
  action?: ToastAction
}

const message = createStore<ToastMessage | null>(null)
let timer: number | undefined

/** Новое сообщение заменяет прежнее. */
export function toast(text: string, action?: ToastAction): void {
  message.set({ text, action })
  window.clearTimeout(timer)
  timer = window.setTimeout(() => message.set(null), action ? ACTION_TOAST_MS : VISIBLE_MS)
}

export function notify(key: MessageKey, params?: Params): void {
  toast(translate(key, params))
}

/** Нажимать кнопку уже бессмысленно. */
export function dismissToastAction(action: ToastAction): void {
  if (message.get()?.action !== action) return
  window.clearTimeout(timer)
  message.set(null)
}

export const useToastMessage = () => useStore(message)
