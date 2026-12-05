import { createStore, useStore } from '../store'

/** Есть только в Chrome и Edge. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const store = createStore<InstallPromptEvent | null>(null)

/** Браузер присылает событие сразу после загрузки, ещё до экрана входа: его нужно поймать и придержать. */
export function trackInstallPrompt(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    // Без этого Chrome на Android сам покажет свою плашку поверх экрана входа.
    event.preventDefault()
    store.set(event as InstallPromptEvent)
  })
  window.addEventListener('appinstalled', () => store.set(null))
}

export const useCanPromptInstall = () => useStore(store) !== null

/** Второй раз prompt() у события не вызвать. */
let asked: InstallPromptEvent | null = null

/** Кнопка уходит после любого ответа: событие одноразовое. Новое событие от браузера вернёт её. */
export async function promptInstall(): Promise<void> {
  const event = store.get()
  if (!event || event === asked) return
  asked = event
  try {
    await event.prompt()
    await event.userChoice
  } finally {
    if (store.get() === event) store.set(null)
  }
}
