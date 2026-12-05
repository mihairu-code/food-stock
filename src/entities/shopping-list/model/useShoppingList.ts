import { useMemo } from 'react'
import { useHomeData } from '@/shared/api'
import { buildShoppingList, type ShoppingEntry } from './buildShoppingList'

export function useShoppingList(): ShoppingEntry[] {
  const { sections, products, shoppingItems } = useHomeData()
  return useMemo(() => buildShoppingList({ sections, products, shoppingItems }), [sections, products, shoppingItems])
}
