import type { Translate } from '@/shared/i18n'

/** Заголовок, текст и кнопка подтверждения выхода из дома. `lastHome` — после выхода домов не останется. */
export function leaveHomeText(t: Translate, homeName: string, lastHome: boolean) {
  return {
    title: t('confirm.leaveTitle', { home: homeName }),
    description: t(lastHome ? 'confirm.leaveLastText' : 'confirm.leaveText'),
    confirmLabel: t('confirm.leave'),
  }
}
