import { notifyManager, QueryClient } from '@tanstack/react-query'

// По умолчанию кэш оповещает экраны таймером, и при занятом телефоне правка появляется с паузой; микрозадача — в ближайшем кадре.
notifyManager.setScheduler(queueMicrotask)

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 15_000, retry: 1 },
  },
})
