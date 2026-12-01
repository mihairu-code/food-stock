import type { MessageKey } from '@/shared/i18n'
import type { InstallDevice, InstallTarget } from '@/shared/lib/install/install'

const COMPUTER_LEAD: Partial<Record<InstallDevice, MessageKey>> = {
  mac: 'install.leadMac',
  windows: 'install.leadWindows',
}

/**
 * Пояснение под заголовком карточки установки. На компьютере оно говорит, куда встанет
 * приложение: в Dock на Mac, в «Пуск» на Windows, — способ установки здесь не важен.
 */
export function installLead({ device, method }: InstallTarget): MessageKey {
  if (method === 'none') return 'install.leadNone'
  if (method === 'android') return 'install.leadAndroid'
  if (method === 'ios' || method === 'ios-other') return 'install.leadIos'
  return COMPUTER_LEAD[device] ?? 'install.leadComputer'
}
