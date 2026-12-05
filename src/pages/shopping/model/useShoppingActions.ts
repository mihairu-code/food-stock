import { useMemo } from 'react'
import { DROPPED_FROM_LIST, PURCHASED, useSetProductState } from '@/entities/product'
import { useDeleteShoppingItem } from '@/entities/shopping-item'
import { removeWithUndo, type Product, type ShoppingItem } from '@/shared/api'
import { noteBought } from '@/shared/lib/coach/tips'
import { openSheet } from '@/shared/ui'

/** С ручными позициями того же названия — одним тостом. */
const asBought = (product: Product, items: ShoppingItem[]) => ({
  id: product.id,
  kind: 'bought' as const,
  also: items.map((item) => ({ id: item.id, kind: 'shopping-item' as const })),
  message: 'toast.backHome' as const,
  params: { name: product.name },
})

export interface ShoppingActions {
  /** С ним уходят ручные позиции того же названия (от прежних версий); «Вернуть» ставит всё на места. */
  buyProduct: (product: Product, manualTwins: ShoppingItem[]) => void
  /** Есть дома продукт с тем же названием — отмечается он; иначе шторка спрашивает раздел. */
  buyItem: (item: ShoppingItem, homeProduct: Product | undefined) => void
  /** Продукт остаётся дома закончившимся — иначе удаление не отличалось бы от покупки. */
  dropProduct: (product: Product) => void
  editProduct: (product: Product) => void
  editItem: (item: ShoppingItem) => void
  deleteItem: (item: ShoppingItem) => void
}

/** Объект стабилен — для memo-строк. */
export function useShoppingActions(): ShoppingActions {
  const { mutateAsync: setStateAsync } = useSetProductState()
  const { mutateAsync: deleteItemById } = useDeleteShoppingItem()

  return useMemo<ShoppingActions>(
    () => ({
      buyProduct(product, manualTwins) {
        noteBought(product.id)
        removeWithUndo({
          ...asBought(product, manualTwins),
          commit: async () => {
            await setStateAsync({ id: product.id, state: PURCHASED })
            await Promise.all(manualTwins.map((item) => deleteItemById(item.id)))
          },
        })
      },
      buyItem(item, homeProduct) {
        if (!homeProduct) return openSheet({ type: 'purchase', item })
        noteBought(homeProduct.id)
        removeWithUndo({
          ...asBought(homeProduct, [item]),
          commit: async () => {
            await setStateAsync({ id: homeProduct.id, state: PURCHASED })
            await deleteItemById(item.id)
          },
        })
      },
      dropProduct(product) {
        removeWithUndo({
          id: product.id,
          kind: 'from-list',
          commit: () => setStateAsync({ id: product.id, state: DROPPED_FROM_LIST }),
          message: 'toast.ranOutRemoved',
          params: { name: product.name },
        })
      },
      editProduct(product) {
        openSheet({ type: 'edit-product', product })
      },
      editItem(item) {
        openSheet({ type: 'edit-item', item })
      },
      deleteItem(item) {
        removeWithUndo({
          id: item.id,
          kind: 'shopping-item',
          commit: () => deleteItemById(item.id),
          message: 'toast.removedFromList',
          params: { name: item.name },
        })
      },
    }),
    [setStateAsync, deleteItemById],
  )
}
