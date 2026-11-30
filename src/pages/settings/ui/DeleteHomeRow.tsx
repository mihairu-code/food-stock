import { useDeleteHousehold } from '@/entities/household'
import { useMembers } from '@/entities/member'
import { useHomeData } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { useSession } from '@/shared/session'
import { openSheet, SettingRow } from '@/shared/ui'

/**
 * Удалить дом — только владельцу (решение 0027). Строка зависит от того, кто ещё в доме:
 * - общий дом — «Удалить дом у всех»: участники просто потеряют его из списка;
 * - один в доме и есть другой — «Удалить дом», дальше откроется другой;
 * - один и дом последний — «Очистить дом»: после удаления приложение создаст новый пустой,
 *   совсем без дома приложение не работает.
 */
export function DeleteHomeRow() {
  const t = useT()
  const { household, role, memberships } = useSession()
  const members = useMembers().data
  const { products } = useHomeData()
  const remove = useDeleteHousehold()

  if (role !== 'owner' || !members) return null

  const shared = members.length > 1
  const next = memberships.find((membership) => membership.household.id !== household.id)?.household
  const home = household.name

  const row = shared
    ? {
        title: t('settings.deleteHomeAll'),
        meta: t('settings.deleteHomeAllMeta'),
        sheetTitle: t('confirm.deleteHomeAllTitle', { home }),
        text: t('confirm.deleteHomeAllText', {
          members: t('n.members', { count: members.length }),
          products: t('n.products', { count: products.length }),
        }),
        confirm: t('confirm.deleteHome'),
      }
    : next
      ? {
          title: t('settings.deleteHome'),
          meta: t('settings.deleteHomeMeta', { next: next.name }),
          sheetTitle: t('confirm.deleteHomeTitle', { home }),
          text: t('confirm.deleteHomeText', { next: next.name }),
          confirm: t('confirm.deleteHome'),
        }
      : {
          title: t('settings.clearHome'),
          meta: t('settings.clearHomeMeta'),
          sheetTitle: t('confirm.clearHomeTitle', { home }),
          text: t('confirm.clearHomeText'),
          confirm: t('confirm.clearHome'),
        }

  return (
    <SettingRow
      danger
      title={row.title}
      meta={row.meta}
      disabled={remove.isPending}
      onClick={() =>
        openSheet({
          type: 'confirm',
          title: row.sheetTitle,
          description: row.text,
          confirmLabel: row.confirm,
          onConfirm: () => remove.mutate(),
        })
      }
    />
  )
}
