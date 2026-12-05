import type { MessageKey } from '@/shared/i18n'
import type { InstallDevice, InstallTarget } from '@/shared/lib/install/install'

const COMPUTER_LEAD: Partial<Record<InstallDevice, MessageKey>> = {
  mac: 'install.leadMac',
  windows: 'install.leadWindows',
}

/** На компьютере говорит, куда встанет приложение: в Dock или в «Пуск». */
export function installLead({ device, method }: InstallTarget): MessageKey {
  if (method === 'none') return 'install.leadNone'
  if (method === 'android') return 'install.leadAndroid'
  if (method === 'ios' || method === 'ios-other') return 'install.leadIos'
  return COMPUTER_LEAD[device] ?? 'install.leadComputer'
}
