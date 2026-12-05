/* Данные приложения: контракт хранилища, его реализации, кэш запросов и типы записей. */
export type {
  Backend,
  DataChange,
  HomeTable,
  HouseholdPatch,
  NewFeedback,
  NewProduct,
  NewSection,
  NewShoppingItem,
  ProductPatch,
  SectionPatch,
  ShoppingItemPatch,
} from './backend'
export { limitMessage } from './backendError'
export { backend } from './currentBackend'
export {
  placeProducts,
  placeSections,
  placeShopping,
  withState,
  type HomeData,
  type ProductState,
} from './homeDataRules'
export { invitesQuery, membersQuery, membershipsQuery, prefetchHome } from './homeQueries'
export { isPendingProduct, pendingProductId } from './pendingProduct'
export { removeWithUndo } from './pendingRemovals'
export { queryClient } from './queryClient'
export { qk } from './queryKeys'
export { dropSnapshot, openSnapshot } from './snapshot'
export type * from './types'
export { NEW_PRODUCT_KIND } from './types'
export { useAction } from './useAction'
export { useHomeData } from './useHomeData'
export { useHomeMutation } from './useHomeMutation'
