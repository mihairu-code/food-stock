import type { Household, Product, Section, ShoppingItem } from '@/shared/api'
import { createStore, useStore } from '@/shared/lib/store'
import type { ConfirmSheetProps } from './ConfirmSheet'

/** «Свой раздел» на пустом доме: шторка не создаёт раздел, а отдаёт название и иконку. */
export interface SectionPick {
  taken: readonly string[]
  onPick: (picked: { name: string; icon: string }) => void
}

/** Одновременно открыта только одна шторка. */
export type SheetRequest =
  /** name — то, что искали и не нашли. */
  | { type: 'add-product'; sectionId?: string; name?: string }
  | { type: 'edit-product'; product: Product }
  | { type: 'add-section'; pick?: SectionPick }
  | { type: 'manage-section'; section: Section }
  | { type: 'add-item' }
  | { type: 'edit-item'; item: ShoppingItem }
  | { type: 'purchase'; item: ShoppingItem }
  | { type: 'invite-link'; link: string }
  | { type: 'join' }
  | { type: 'my-name'; current: string }
  | { type: 'edit-home' }
  | { type: 'new-home' }
  | { type: 'leave-home'; home?: Household }
  | { type: 'feedback' }
  | { type: 'install' }
  | ({ type: 'confirm' } & ConfirmSheetProps)

const activeSheet = createStore<SheetRequest | null>(null)

/** Шторку рисует SheetHost, поэтому открыть её можно из любого места. */
export const openSheet = (request: SheetRequest): void => activeSheet.set(request)

export const closeSheet = (): void => activeSheet.set(null)

export const useActiveSheet = () => useStore(activeSheet)
