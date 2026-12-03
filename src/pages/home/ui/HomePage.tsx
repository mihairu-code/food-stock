import { Plus } from 'lucide-react'
import { useMemo } from 'react'
import { useSortedSections } from '@/entities/section'
import { useGoogleAvailable, useGoogleSignIn } from '@/features/account'
import { useNewInviteLink } from '@/features/invite-member'
import { matchProductsByName, normalizeQuery, SEARCH_MIN_PRODUCTS, useHomeSearch } from '@/features/home-search'
import { useHomeCoach } from '@/features/tips'
import { useHomeData } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { rich } from '@/shared/i18n/rich'
import { AddRow, EmptyState, openSheet, StatusNote, SummaryBar } from '@/shared/ui'
import { expandSection, useCollapsedIds } from '../model/useCollapsedSections'
import { useProductActions } from '../model/useProductActions'
import { useSearchAnnouncement } from '../model/useSearchAnnouncement'
import { ReadySections } from './ReadySections'
import { SectionBoard } from './SectionBoard'

const addSection = () => openSheet({ type: 'add-section' })

export function HomePage() {
  const t = useT()
  const { products, isLoading, isError } = useHomeData()
  const sections = useSortedSections()
  const search = useHomeSearch()
  const query = search.open ? normalizeQuery(search.query) : ''
  // Сколько найдено во всём доме — для пустого результата и скринридера. Разделы считают своё сами.
  const foundCount = useMemo(() => (query ? matchProductsByName(products, query).length : 0), [products, query])
  const announcement = useSearchAnnouncement(
    query ? (foundCount > 0 ? t('search.found', { count: foundCount }) : t('search.nothing')) : '',
  )

  const collapsed = useCollapsedIds()
  const { deleteProduct } = useProductActions()
  const googleAvailable = useGoogleAvailable()
  const { mutate: signIn } = useGoogleSignIn()
  const newInviteLink = useNewInviteLink()
  useHomeCoach({
    sections,
    products,
    loaded: !isLoading && !isError,
    searchOpen: search.open,
    searchShown: products.length >= SEARCH_MIN_PRODUCTS,
    collapsed,
    expandSection,
    googleAvailable,
    signIn: () => signIn(),
    deleteProduct,
    invite: newInviteLink.create,
  })

  if (isLoading) return <StatusNote loading>{t('home.loading')}</StatusNote>
  if (isError) return <StatusNote>{t('common.loadError')}</StatusNote>

  if (sections.length === 0) return <ReadySections />

  const atHome = products.filter((product) => product.is_available).length
  // Что набрали, без лишних пробелов: так это в тексте пустого поиска, а с заглавной
  // буквы — в названии нового продукта.
  const typed = search.query.trim().replace(/\s+/g, ' ')
  const searchedName = typed.charAt(0).toLocaleUpperCase() + typed.slice(1)

  return (
    <>
      <SummaryBar onAdd={() => openSheet({ type: 'add-product' })}>
        {rich(t('home.summary', { count: atHome }))}
      </SummaryBar>

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      {query && foundCount === 0 ? (
        <EmptyState
          emoji="🔍"
          title={t('search.emptyTitle')}
          text={t('search.emptyText', { query: typed })}
        >
          <button
            className="btn"
            type="button"
            onClick={() => openSheet({ type: 'add-product', name: searchedName })}
          >
            <Plus size={16} /> {t('search.add', { name: searchedName })}
          </button>
        </EmptyState>
      ) : (
        <SectionBoard sections={sections} products={products} query={query} />
      )}

      {/* Во время поиска — только найденное: добавлять разделы незачем. */}
      {!query && <AddRow label={t('section.newTitle')} onClick={addSection} coach="new-section" />}
    </>
  )
}
