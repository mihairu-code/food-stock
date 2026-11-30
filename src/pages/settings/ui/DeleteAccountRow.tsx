import { useDeleteAccount } from '@/features/account'
import { membersQuery, queryClient } from '@/shared/api'
import { useLang, useT } from '@/shared/i18n'
import { notify } from '@/shared/lib/toast'
import { useSession } from '@/shared/session'
import { openSheet, SettingRow } from '@/shared/ui'

/**
 * «Удалить аккаунт и данные» (решение 0026). Перед подтверждением называет дома, где
 * человек один: они исчезнут со всеми продуктами. Из остальных он просто уйдёт.
 */
export function DeleteAccountRow() {
  const t = useT()
  const { lang } = useLang()
  const { memberships } = useSession()
  const deleteAccount = useDeleteAccount()

  async function confirmDeletion() {
    let soloHomes: string[]
    try {
      const members = await Promise.all(
        memberships.map((membership) => queryClient.fetchQuery(membersQuery(membership.household.id))),
      )
      soloHomes = memberships.filter((_, index) => members[index].length <= 1).map((m) => m.household.name)
    } catch {
      notify('common.actionError')
      return
    }
    const homes = new Intl.ListFormat(lang, { type: 'conjunction' }).format(soloHomes)
    openSheet({
      type: 'confirm',
      title: t('confirm.deleteAccountTitle'),
      description: [t('confirm.deleteAccountText'), soloHomes.length ? t('confirm.deleteAccountHomes', { homes }) : '']
        .filter(Boolean)
        .join(' '),
      confirmLabel: t('confirm.deleteAccount'),
      onConfirm: () => deleteAccount.mutate(),
    })
  }

  return (
    <SettingRow
      danger
      title={t('settings.deleteAccount')}
      meta={t('settings.deleteAccountMeta')}
      disabled={deleteAccount.isPending}
      onClick={() => void confirmDeletion()}
    />
  )
}
