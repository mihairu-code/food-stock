import {
  backend,
  placeShopping,
  useHomeMutation,
  withState,
  type ProductState,
  type ShoppingItem,
} from '@/shared/api'

export function useReorderShopping() {
  return useHomeMutation(
    (ids: string[]) => backend.reorderShopping(ids),
    (cache, ids) => {
      // Места раскладываются по двум спискам: продукты дома и ручные позиции.
      cache.products((products) => placeShopping({ products, shoppingItems: [] }, ids).products)
      cache.shoppingItems((shoppingItems) => placeShopping({ products: [], shoppingItems }, ids).shoppingItems)
    },
  )
}

export interface ItemReplacement {
  item: ShoppingItem
  productId: string
  /** Только если продукт ещё не в покупках. */
  state?: ProductState
  /** Продукт — на месте позиции. */
  order: string[]
}

/** Продукт занимает место ручной позиции с тем же названием, сама позиция удаляется. */
export function useReplaceItemWithProduct() {
  return useHomeMutation(
    async ({ item, productId, state, order }: ItemReplacement) => {
      if (state) await backend.setProductState(productId, state)
      await backend.reorderShopping(order)
      await backend.deleteShoppingItem(item.id)
    },
    (cache, { item, productId, state, order }) => {
      const now = new Date().toISOString()
      cache.products((products) => {
        const listed = state
          ? products.map((product) => (product.id === productId ? withState(product, state, now) : product))
          : products
        return placeShopping({ products: listed, shoppingItems: [] }, order).products
      })
      cache.shoppingItems((shoppingItems) => {
        const left = shoppingItems.filter((candidate) => candidate.id !== item.id)
        return placeShopping({ products: [], shoppingItems: left }, order).shoppingItems
      })
    },
  )
}
