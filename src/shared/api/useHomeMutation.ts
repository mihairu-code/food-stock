import { useMutation } from '@tanstack/react-query'
import { useCallback } from 'react'
import { notify } from '@/shared/lib/toast'
import { useHouseholdId } from '@/shared/session'
import { limitMessage } from './backendError'
import { commitPendingRemovals } from './pendingRemovals'
import { queryClient } from './queryClient'
import { qk } from './queryKeys'
import type { Product, Section, ShoppingItem } from './types'

type ListPatch<T> = (change: (list: T[]) => T[]) => void

export interface CachePatch {
  sections: ListPatch<Section>
  products: ListPatch<Product>
  shoppingItems: ListPatch<ShoppingItem>
}

const homeMutationKey = (hid: string) => ['home-mutation', hid] as const

const patchList =
  <T>(key: readonly unknown[]): ListPatch<T> =>
  (change) =>
    queryClient.setQueryData<T[]>(key, (old) => (old ? change(old) : old))

/**
 * Кэш правится сразу, запрос уходит следом; при ошибке кэш откатывается. Мутации одного
 * дома идут строго по очереди (scope). Тост об успехе показывает вызывающий код сразу после
 * mutate: шторка к onSuccess уже закрыта.
 */
export function useHomeMutation<V, R = unknown>(
  mutationFn: (variables: V) => Promise<R>,
  optimistic: (cache: CachePatch, variables: V) => void,
) {
  const hid = useHouseholdId()

  const mutation = useMutation({
    mutationKey: homeMutationKey(hid),
    scope: { id: `home:${hid}` },
    mutationFn,
    onMutate: async (variables: V) => {
      await queryClient.cancelQueries({ queryKey: qk.home(hid) })
      const snapshot = {
        sections: queryClient.getQueryData<Section[]>(qk.sections(hid)),
        products: queryClient.getQueryData<Product[]>(qk.products(hid)),
        shoppingItems: queryClient.getQueryData<ShoppingItem[]>(qk.shoppingItems(hid)),
      }
      optimistic(
        {
          sections: patchList<Section>(qk.sections(hid)),
          products: patchList<Product>(qk.products(hid)),
          shoppingItems: patchList<ShoppingItem>(qk.shoppingItems(hid)),
        },
        variables,
      )
      return snapshot
    },
    onError: (error, _variables, snapshot) => {
      if (snapshot) {
        queryClient.setQueryData(qk.sections(hid), snapshot.sections)
        queryClient.setQueryData(qk.products(hid), snapshot.products)
        queryClient.setQueryData(qk.shoppingItems(hid), snapshot.shoppingItems)
      }
      const limit = limitMessage(error)
      if (limit) notify(limit.key, limit.params)
      else notify('common.saveError')
    },
    onSettled: () => {
      // Ответ сервера затёр бы оптимистичное состояние других правок в очереди; перечитываем после последней.
      if (queryClient.isMutating({ mutationKey: homeMutationKey(hid) }) > 1) return
      return queryClient.invalidateQueries({ queryKey: qk.home(hid) })
    },
  })

  // Отложенные удаления уходят раньше новой правки: она посчитана по экрану, где удалённого уже нет.
  const { mutate: send, mutateAsync: sendAsync } = mutation
  const mutate = useCallback<typeof send>(
    (...args) => {
      commitPendingRemovals()
      send(...args)
    },
    [send],
  )
  const mutateAsync = useCallback<typeof sendAsync>(
    (...args) => {
      commitPendingRemovals()
      return sendAsync(...args)
    },
    [sendAsync],
  )
  return { ...mutation, mutate, mutateAsync }
}
