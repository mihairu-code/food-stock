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

/* Идентификатор новой записи выдаёт клиент: так строку можно показать в списке
   сразу, не дожидаясь ответа сервера, и она не «переедет» после сохранения. */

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

/** Что меняется в продукте при правке. Отметки «дома» и «в покупках» правят отдельно. */
export interface ProductPatch {
  name: string
  icon: string | null
}

export interface ShoppingItemPatch {
  name: string
  icon: string | null
}

/** Таблицы с данными дома, строки которых приходят в событиях целиком. */
export type HomeTable = 'sections' | 'products' | 'shopping_items'

/**
 * Изменение, сделанное не в этой вкладке: другим участником или на другом устройстве.
 * Строки разделов, продуктов и ручных покупок приходят целиком — кэш правится без
 * запроса к серверу. Об остальном известно только, в какой таблице оно случилось.
 */
export type DataChange =
  | { kind: 'upsert'; table: HomeTable; row: Section | Product | ShoppingItem }
  /** Удалённая строка: событие знает только её идентификатор (у ссылки-приглашения тоже). */
  | { kind: 'delete'; table: HomeTable | 'household_invites'; id: string }
  | { kind: 'table'; table: 'households' | 'household_members' | 'household_invites' }
  /** Неизвестно, что изменилось (соединение восстановилось, правка в другой вкладке демо-режима). */
  | { kind: 'everything' }

/** Отзыв из настроек (решение 0024). */
export interface NewFeedback {
  kind: 'bug' | 'idea'
  message: string
  /** Как ответить — по желанию человека. */
  contact: string | null
  /** Снимок служебных сведений на момент отправки: без названий, имён и почты. */
  context: Record<string, string | number | boolean | null>
}

/** 'too-many' — сегодня этот пользователь уже отправил пять отзывов. */
export type FeedbackResult = 'sent' | 'too-many'

export interface NewShoppingItem {
  id: string
  name: string
  icon: string | null
}

/**
 * Единственная граница между интерфейсом и хранилищем.
 * Реализации: localBackend (демо без сервера) и supabaseBackend (общий дом).
 */
export interface Backend {
  readonly mode: 'local' | 'supabase'

  /** Пользователь этого устройства или null, если человек ещё не начинал. */
  currentUser(): Promise<User | null>
  /** Начать без аккаунта: создаёт анонимного пользователя на этом устройстве. */
  continueAnonymously(): Promise<User>
  /** Сессия изменилась (вход, выход) — пользователя нужно перечитать. */
  onAuthChange(callback: () => void): () => void

  /** Настроен ли на сервере вход через Google. */
  googleAvailable(): Promise<boolean>
  /** Уводит на страницу Google; после возврата currentUser() вернёт аккаунт. */
  signInWithGoogle(): Promise<void>
  signOut(): Promise<void>

  /**
   * Слияние анонимного пользователя устройства с аккаунтом. Билет берут до входа,
   * а после входа им подтверждают, что данные устройства принадлежат тому же человеку.
   */
  createMergeTicket(): Promise<string>
  previewMerge(ticket: string): Promise<MergePreview>
  /** Возвращает дом, который стоит открыть; null — сливать было нечего. */
  completeMerge(ticket: string, keep: MergeKeep | null): Promise<string | null>

  /** Записывает устройство, фото аккаунта и (если своё не задано) имя во все дома пользователя. */
  syncProfile(device: string, displayName: string): Promise<void>
  /** Отмечает, что пользователь открыл приложение: по этой дате удаляются заброшенные анонимные. */
  markVisit(): Promise<void>

  /** Дома пользователя в его порядке: переставленные, затем остальные по времени вступления. */
  listMemberships(): Promise<Membership[]>
  /** Свой порядок домов после перетаскивания в меню домов (миграция 0023). */
  reorderHouseholds(householdIds: string[]): Promise<void>
  createHousehold(name: string, displayName: string): Promise<string>
  /** Название и аватарка дома; меняет владелец. */
  updateHousehold(householdId: string, patch: HouseholdPatch): Promise<void>

  listMembers(householdId: string): Promise<Member[]>
  setDisplayName(householdId: string, displayName: string): Promise<void>
  removeMember(householdId: string, userId: string): Promise<void>
  /**
   * Самому покинуть дом. Уходит владелец — владельцем становится `heirId`, а без него тот,
   * кто в доме дольше всех (решения 0022 и 0027). Последнему участнику уйти нельзя.
   */
  leaveHousehold(householdId: string, heirId?: string): Promise<void>
  /** Владелец удаляет дом со всеми данными — у всех участников (решение 0027). */
  deleteHousehold(householdId: string): Promise<void>
  /** Удаляет пользователя: он уходит из всех домов, дома, где он один, удаляются (0018). */
  deleteMyAccount(): Promise<void>

  /** Отзыв автору приложения. Прочитать отзывы из приложения нельзя. */
  sendFeedback(feedback: NewFeedback): Promise<FeedbackResult>

  listInvites(householdId: string): Promise<Invite[]>
  /** Создаёт одноразовую ссылку и возвращает её токен — больше его получить нельзя. */
  createInvite(householdId: string): Promise<string>
  deleteInvite(inviteId: string): Promise<void>
  /** Вступить в дом по токену из ссылки; возвращает идентификатор дома. */
  joinHousehold(token: string, displayName: string): Promise<string>

  listSections(householdId: string): Promise<Section[]>
  listProducts(householdId: string): Promise<Product[]>
  listShoppingItems(householdId: string): Promise<ShoppingItem[]>

  createSection(householdId: string, input: NewSection): Promise<Section>
  updateSection(sectionId: string, patch: SectionPatch): Promise<void>
  /** Каскадно удаляет продукты раздела (и тем самым их строки в покупках). */
  deleteSection(sectionId: string): Promise<void>
  /** Новый порядок разделов дома: идентификаторы сверху вниз. */
  reorderSections(sectionIds: string[]): Promise<void>

  createProduct(householdId: string, input: NewProduct): Promise<Product>
  /** Записывает обе отметки продукта сразу: наличие дома и «в покупках». */
  setProductState(productId: string, state: ProductState): Promise<void>
  /** Название, иконка и вид продукта. Место в покупках при этом не меняется. */
  updateProduct(productId: string, patch: ProductPatch): Promise<void>
  deleteProduct(productId: string): Promise<void>
  /**
   * Продукты раздела в новом порядке, сверху вниз. Продукт из другого раздела,
   * оказавшийся в списке, переносится в этот раздел.
   */
  reorderProducts(sectionId: string, productIds: string[]): Promise<void>

  createShoppingItem(householdId: string, input: NewShoppingItem): Promise<ShoppingItem>
  updateShoppingItem(itemId: string, patch: ShoppingItemPatch): Promise<void>
  deleteShoppingItem(itemId: string): Promise<void>
  /** Список покупок в новом порядке: идентификаторы продуктов и ручных позиций вперемешку, сверху вниз. */
  reorderShopping(ids: string[]): Promise<void>
  /** Атомарно: создать продукт в разделе и убрать позицию из покупок. */
  purchaseShoppingItem(itemId: string, sectionId: string): Promise<void>

  /**
   * Сообщает об изменениях в домах пользователя, сделанных не в этой вкладке (другой
   * участник или устройство). Изменения чужих домов сюда не попадают.
   */
  subscribe(householdIds: readonly string[], onChange: (change: DataChange) => void): () => void

  /** Только локальный режим: вернуть демо-данные к исходным. */
  resetLocalData?(): Promise<void>
}
