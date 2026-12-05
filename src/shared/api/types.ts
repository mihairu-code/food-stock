/** Прежний тип продукта; с 1.3 не читается (решение 0020), столбец остался для прежних версий приложения. */
export type ProductKind = 'staple' | 'one_off'

/** Прежние версии считают такой продукт постоянным. */
export const NEW_PRODUCT_KIND: ProductKind = 'staple'
export type Role = 'owner' | 'member'

/** Без аккаунта — анонимный и только на этом устройстве; с Google — один на всех устройствах. */
export interface User {
  id: string
  isAnonymous: boolean
  email: string | null
  name: string | null
  avatarUrl: string | null
  /** По этой дате показывают подсказки. */
  createdAt: string | null
}

export interface Household {
  id: string
  name: string
  /** Эмодзи; без неё в шапке стоят инициалы участников. */
  icon?: string | null
  created_at: string
}

export interface Membership {
  household: Household
  role: Role
}

export interface Member {
  household_id: string
  user_id: string
  role: Role
  display_name: string
  /** «Safari · iPhone». */
  device: string
  avatar_url?: string | null
  created_at: string
}

export interface MergeHome {
  id: string
  name: string
  sections: number
  products: number
  shopping_items: number
  members: number
}

export interface MergePreview {
  /** У устройства и аккаунта разные дома с данными — оставить можно только одни. */
  needs_choice: boolean
  device: MergeHome[]
  account: MergeHome[]
}

export type MergeKeep = 'device' | 'account'

/** Сам токен нигде не хранится. */
export interface Invite {
  id: string
  household_id: string
  created_at: string
  expires_at: string
}

export interface Section {
  id: string
  household_id: string
  name: string
  icon: string | null
  sort_order: number
  created_at: string
}

export interface Product {
  id: string
  household_id: string
  section_id: string
  name: string
  icon: string | null
  kind: ProductKind
  is_available: boolean
  /** Не зависит от наличия: можно докупать то, что ещё есть. */
  to_buy: boolean
  /** Есть, только если раздел переставляли; остальные стоят после в порядке добавления. */
  sort_order?: number | null
  /** Сбрасывается, когда продукт уходит из покупок. */
  shopping_order?: number | null
  created_at: string
  updated_at: string
  created_by: string | null
}

/** Продукты дома попадают в покупки отметкой `to_buy`, а не копией. */
export interface ShoppingItem {
  id: string
  household_id: string
  name: string
  icon: string | null
  sort_order?: number | null
  created_at: string
  created_by: string | null
}
