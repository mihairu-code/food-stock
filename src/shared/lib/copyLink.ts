import { notify } from './toast'

/** Без доступа к буферу ссылку выделяют вручную. */
export async function copyLink(link: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(link)
    notify('toast.copied')
  } catch {
    notify('toast.copyError')
  }
}
