import { Minus, Plus } from 'lucide-react'
import { memo } from 'react'
import { ProductStockIcon, stockState, type StockState } from '@/entities/product'
import type { NameMatch } from '@/features/home-search'
import { isPendingProduct, type Product } from '@/shared/api'
import { useT, type MessageKey } from '@/shared/i18n'
import { ListRow } from '@/shared/ui'
import type { ProductActions } from '../model/useProductActions'

interface ProductRowProps {
  product: Product
  actions: ProductActions
  droppable?: boolean
  match?: NameMatch
  ghost?: boolean
}

/** Отличие от соседнего состояния стоит первым: «Есть дома» и «В покупках · ещё есть». */
function stockCaptionKey(product: Product, stock: StockState): MessageKey {
  if (stock === 'out') return product.to_buy ? 'product.outInList' : 'product.out'
  if (stock === 'low') return 'product.inList'
  return 'product.atHome'
}

/** Состояние словами, чтобы скринридер не зависел от цвета точки. */
const MAIN_LABEL_KEYS: Record<StockState, MessageKey> = {
  in: 'product.markOut',
  low: 'product.markOutInList',
  out: 'product.markIn',
}

/** Нажатие на иконку или название — закончился или снова дома; кнопка справа — в покупки или из них. */
export const ProductRow = memo(function ProductRow({
  product,
  actions,
  droppable = true,
  match,
  ghost = false,
}: ProductRowProps) {
  const t = useT()
  const { name, to_buy: toBuy } = product
  const stock = stockState(product)

  return (
    <ListRow
      id={product.id}
      kind="product"
      dragDescription={t('dnd.product')}
      icon={<ProductStockIcon icon={product.icon} />}
      name={name}
      highlight={match}
      meta={t(stockCaptionKey(product, stock))}
      stock={stock}
      // Перенесённый из покупок продукт ещё не получил настоящий id.
      disabled={isPendingProduct(product.id)}
      droppable={droppable}
      ghost={ghost}
      main={{
        label: t(MAIN_LABEL_KEYS[stock], { name }),
        onClick: () => actions.toggleStock(product),
      }}
      toggle={{
        label: t(toBuy ? 'product.removeFromList' : 'product.addToList', { name }),
        icon: toBuy ? <Minus size={18} /> : <Plus size={18} />,
        on: toBuy,
        onClick: () => actions.toggleList(product),
      }}
      editLabel={t('product.edit', { name })}
      onEdit={() => actions.edit(product)}
      removeLabel={t('product.delete', { name })}
      removeSwipeLabel={t('common.delete')}
      onRemove={() => actions.deleteProduct(product)}
      coach={ghost ? undefined : `item-${product.id}`}
    />
  )
})
