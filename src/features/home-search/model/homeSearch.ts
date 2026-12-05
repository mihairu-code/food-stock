import { createStore, useStore } from '@/shared/lib/store'

/** Меньше — дом умещается на нескольких экранах, и найти глазами быстрее, чем открыть поиск. */
export const SEARCH_MIN_PRODUCTS = 20

interface HomeSearchState {
  open: boolean
  query: string
  /** null — поиск закрыт уходом на другую вкладку или в другой дом. */
  restoreScroll: number | null
}

const CLOSED: HomeSearchState = { open: false, query: '', restoreScroll: null }

const homeSearch = createStore<HomeSearchState>(CLOSED)
let scrollBeforeSearch = 0

/** Поле фокусирует тот, кто вызвал, — в том же обработчике нажатия. */
export function openHomeSearch(): void {
  if (homeSearch.get().open) return
  scrollBeforeSearch = window.scrollY
  homeSearch.set({ open: true, query: '', restoreScroll: null })
}

/** `leavingHome` — прокрутку окна трогать нельзя, она уже чужая. */
export function closeHomeSearch({ leavingHome = false } = {}): void {
  if (!homeSearch.get().open) return
  homeSearch.set({ ...CLOSED, restoreScroll: leavingHome ? null : scrollBeforeSearch })
}

export function setHomeSearchQuery(query: string): void {
  const current = homeSearch.get()
  if (current.open && current.query !== query) homeSearch.set({ ...current, query })
}

/** Пока открыт поиск — место до поиска, а не в отфильтрованном списке. */
export const homeScrollToRemember = (): number => (homeSearch.get().open ? scrollBeforeSearch : window.scrollY)

export const useHomeSearch = () => useStore(homeSearch)
