import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useHouseholdId } from '@/shared/session'
import type { HomeData } from './homeDataRules'
import { productsQuery, sectionsQuery, shoppingItemsQuery } from './homeQueries'
import { usePendingRemovals, withoutPendingRemovals } from './pendingRemovals'

const EMPTY: never[] = []

interface HomeDataState extends HomeData {
  isLoading: boolean
  /** Сбой фонового обновления сюда не попадает: остаются прежние данные. */
  isError: boolean
}

/** Удалённое, которое ещё можно вернуть из тоста, сюда уже не попадает. */
export function useHomeData(): HomeDataState {
  const householdId = useHouseholdId()
  const sections = useQuery(sectionsQuery(householdId))
  const products = useQuery(productsQuery(householdId))
  const shoppingItems = useQuery(shoppingItemsQuery(householdId))
  const hidden = usePendingRemovals()
  // Строки сравнивают списки по ссылке, поэтому пересобираем только при изменениях.
  const visible = useMemo(
    () =>
      withoutPendingRemovals(
        {
          sections: sections.data ?? EMPTY,
          products: products.data ?? EMPTY,
          shoppingItems: shoppingItems.data ?? EMPTY,
        },
        hidden,
      ),
    [sections.data, products.data, shoppingItems.data, hidden],
  )
  return {
    ...visible,
    isLoading: sections.isPending || products.isPending || shoppingItems.isPending,
    isError: sections.isLoadingError || products.isLoadingError || shoppingItems.isLoadingError,
  }
}
