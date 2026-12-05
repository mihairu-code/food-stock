import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import type { StockState } from '@/entities/product'
import { useT } from '@/shared/i18n'
import { ListRow } from '@/shared/ui'

interface ShoppingRowProps {
  id: string
  name: string
  meta: string
  icon: ReactNode
  /** У ручной позиции не задаётся — точки нет. */
  stock?: StockState
  ghost?: boolean
  onBuy: () => void
  onEdit: () => void
  onRemove: () => void
}

/** Та же строка, что на «Доме», но справа галочка «Куплено», а удаление убирает из списка. */
export function ShoppingRow({ id, name, meta, icon, stock, ghost = false, onBuy, onEdit, onRemove }: ShoppingRowProps) {
  const t = useT()
  return (
    <ListRow
      id={id}
      kind="entry"
      dragDescription={t('dnd.product')}
      icon={icon}
      name={name}
      meta={meta}
      stock={stock}
      ghost={ghost}
      toggle={{ label: t('shopping.boughtAria', { name }), icon: <Check size={18} />, onClick: onBuy }}
      editLabel={t('product.edit', { name })}
      onEdit={onEdit}
      removeLabel={t('product.removeFromList', { name })}
      removeSwipeLabel={t('shopping.remove')}
      onRemove={onRemove}
      coach={ghost ? undefined : 'shopping'}
    />
  )
}
