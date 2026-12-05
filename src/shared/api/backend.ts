import type { ProductState } from './homeDataRules'
import type {
  Invite,
  Member,
  Membership,
  MergeKeep,
  MergePreview,
  Product,
  Section,
  ShoppingItem,
  User,
} from './types'

/* id новой записи выдаёт клиент: строка видна сразу и не «переезжает» после сохранения. */

export interface NewSection {
  id: string
  name: string
  icon: string | null
  sort_order: number
}

export interface SectionPatch {
  name: string
  icon: string | null
}

export interface HouseholdPatch {
  name: string
  icon: string | null
}

export interface NewProduct {
  id: string
  section_id: string
  name: string
  icon: string | null
}

/** Отметки «дома» и «в покупках» правят отдельно. */
export interface ProductPatch {
  name: string
  icon: string | null
}

export interface ShoppingItemPatch {
  name: string
  icon: string | null
}

/** Строки этих таблиц приходят в событиях целиком. */
export type HomeTable = 'sections' | 'products' | 'shopping_items'

/** Изменение не из этой вкладки: строки разделов, продуктов и покупок приходят целиком, о прочем — только таблица. */
export type DataChange =
  | { kind: 'upsert'; table: HomeTable; row: Section | Product | ShoppingItem }
  /** Событие удаления знает только id строки. */
  | { kind: 'delete'; table: HomeTable | 'household_invites'; id: string }
  | { kind: 'table'; table: 'households' | 'household_members' | 'household_invites' }
  /** Соединение восстановилось или правка в другой вкладке демо-режима. */
  | { kind: 'everything' }

export interface NewFeedback {
  kind: 'bug' | 'idea'
  message: string
  contact: string | null
  /** Служебные сведения без названий, имён и почты. */
  context: Record<string, string | number | boolean | null>
}

/** too-many — сегодня уже пять отзывов от этого пользователя. */
export type FeedbackResult = 'sent' | 'too-many'

export interface NewShoppingItem {
  id: string
  name: string
  icon: string | null
}

/** Граница между интерфейсом и хранилищем: localBackend (демо) и supabaseBackend. */
export interface Backend {
  readonly mode: 'local' | 'supabase'

  /** null — человек ещё не начинал. */
  currentUser(): Promise<User | null>
  /** Создаёт анонимного пользователя на этом устройстве. */
  continueAnonymously(): Promise<User>
  onAuthChange(callback: () => void): () => void

  googleAvailable(): Promise<boolean>
  /** После возврата с Google currentUser() вернёт аккаунт. */
  signInWithGoogle(): Promise<void>
  signOut(): Promise<void>

  /** Билет берут до входа, а после входа им подтверждают, что данные устройства — того же человека. */
  createMergeTicket(): Promise<string>
  previewMerge(ticket: string): Promise<MergePreview>
  /** null — сливать было нечего. */
  completeMerge(ticket: string, keep: MergeKeep | null): Promise<string | null>

  /** Имя пишется, только если своё не задано. */
  syncProfile(device: string, displayName: string): Promise<void>
  /** По этой дате удаляются заброшенные анонимные пользователи. */
  markVisit(): Promise<void>

  /** Переставленные, затем остальные по времени вступления. */
  listMemberships(): Promise<Membership[]>
  reorderHouseholds(householdIds: string[]): Promise<void>
  createHousehold(name: string, displayName: string): Promise<string>
  updateHousehold(householdId: string, patch: HouseholdPatch): Promise<void>

  listMembers(householdId: string): Promise<Member[]>
  setDisplayName(householdId: string, displayName: string): Promise<void>
  removeMember(householdId: string, userId: string): Promise<void>
  /** Уходит владелец — владельцем становится `heirId`, без него — кто в доме дольше всех. */
  leaveHousehold(householdId: string, heirId?: string): Promise<void>
  deleteHousehold(householdId: string): Promise<void>
  /** Дома, где он один, удаляются. */
  deleteMyAccount(): Promise<void>

  /** Прочитать отзывы из приложения нельзя. */
  sendFeedback(feedback: NewFeedback): Promise<FeedbackResult>

  listInvites(householdId: string): Promise<Invite[]>
  /** Токен возвращается один раз — больше его получить нельзя. */
  createInvite(householdId: string): Promise<string>
  deleteInvite(inviteId: string): Promise<void>
  joinHousehold(token: string, displayName: string): Promise<string>

  listSections(householdId: string): Promise<Section[]>
  listProducts(householdId: string): Promise<Product[]>
  listShoppingItems(householdId: string): Promise<ShoppingItem[]>

  createSection(householdId: string, input: NewSection): Promise<Section>
  updateSection(sectionId: string, patch: SectionPatch): Promise<void>
  /** Каскадно удаляет продукты раздела. */
  deleteSection(sectionId: string): Promise<void>
  reorderSections(sectionIds: string[]): Promise<void>

  createProduct(householdId: string, input: NewProduct): Promise<Product>
  /** Обе отметки сразу: наличие и «в покупках». */
  setProductState(productId: string, state: ProductState): Promise<void>
  /** Место в покупках при этом не меняется. */
  updateProduct(productId: string, patch: ProductPatch): Promise<void>
  deleteProduct(productId: string): Promise<void>
  /** Продукт из другого раздела в списке переносится в этот. */
  reorderProducts(sectionId: string, productIds: string[]): Promise<void>

  createShoppingItem(householdId: string, input: NewShoppingItem): Promise<ShoppingItem>
  updateShoppingItem(itemId: string, patch: ShoppingItemPatch): Promise<void>
  deleteShoppingItem(itemId: string): Promise<void>
  /** Продукты и ручные позиции вперемешку. */
  reorderShopping(ids: string[]): Promise<void>
  /** Атомарно: создать продукт и убрать позицию из покупок. */
  purchaseShoppingItem(itemId: string, sectionId: string): Promise<void>

  /** Изменения не из этой вкладки и только в домах пользователя. */
  subscribe(householdIds: readonly string[], onChange: (change: DataChange) => void): () => void

  /** Только демо-режим. */
  resetLocalData?(): Promise<void>
}
