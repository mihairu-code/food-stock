import type { Product, Section } from '@/shared/api'
import type { Translate } from '@/shared/i18n'
import { setMinimal } from '@/shared/lib/appearance'
import { markCoachSeen, type CoachRequest } from '@/shared/lib/coach/coach'
import type { TipEvents } from '@/shared/lib/coach/tips'
import { completeTourStep, TOUR_DONE, TOUR_STEPS } from '@/shared/lib/coach/tour'
import type { InstallMethod } from '@/shared/lib/install/install'
import { openSheet } from '@/shared/ui'
import {
  accountTipDue,
  homeSettled,
  MINIMAL_AT,
  oneOffDue,
  QUICK_BUYS_FOR_TIP,
  SHOP_ORDER_AT,
  TIPS_FROM_DAY,
  weeksSince,
} from './tipRules'

/* Все окна обучения и советов и условия, при которых экран их предлагает; когда показать — решает очередь в shared/lib/coach. */

/** Когда порядок в разделах уже начинает мешать. */
const DRAG_PRODUCTS_AT = 7
const DRAG_SECTIONS_AT = 3
/** Если не нажали «Не напоминать». */
const ACCOUNT_REPEAT_DAYS = 30

interface CoachBase {
  t: Translate
  /** Экран открыт, данные загружены, поиск закрыт. */
  active: boolean
  /** TOUR_DONE — пройдено. */
  step: number
  tipsEnabled: boolean
  now: number
  days: number
  events: TipEvents
}

export interface HomeCoachContext extends CoachBase {
  sections: readonly Section[]
  products: readonly Product[]
  /** На него встают окна (firstOnBoard). */
  row: Product | undefined
  /** Для шага про плюс. */
  plus: Product | undefined
  /** Давно закончившийся продукт (совет 2). */
  stale: Product | undefined
  /** Самый тесный раздел (совет 6). */
  crowded: { section: Section; count: number } | undefined
  searchShown: boolean
  colorSafe: boolean
  hoverActions: boolean
  minimal: boolean
  anonymous: boolean
  googleAvailable: boolean
  appleBrowser: boolean
  /** undefined — уже установлено. */
  installMethod: InstallMethod | undefined
  /** Меню домов есть только с общим домом (не в демо). */
  homes: number
  supabase: boolean
  /** Владелец, один в доме, не демо. */
  canInvite: boolean
  expandSection: (sectionId: string) => void
  signIn: () => void
  deleteProduct: (product: Product) => void
  invite: () => void
}

export interface ShoppingCoachContext extends CoachBase {
  entries: number
}

type CoachKind = NonNullable<CoachRequest['kind']>

export interface CoachWindow<C extends CoachBase> {
  /** Функция — для окон на конкретный продукт, у каждого свой id. */
  id: string | ((ctx: C) => string)
  /** У шага обучения — номер шага. */
  order: number
  /** Шаг обучения — в свой черёд; совет по функции и предложение — после обучения при включённых советах; совет по привычке — ещё и с третьего дня. */
  kind?: CoachKind
  when: (ctx: C) => boolean
  request: (ctx: C) => Omit<CoachRequest, 'id' | 'order' | 'kind'>
}

function admitted(kind: CoachKind | undefined, order: number, ctx: CoachBase): boolean {
  if (!ctx.active) return false
  // Советы — только после обучения: оно идёт подряд, и совет посреди него сбил бы с шага.
  if (kind === 'tour') return ctx.step === order
  const tipsOn = ctx.tipsEnabled && ctx.step === TOUR_DONE
  return kind === 'tip' ? tipsOn && ctx.days >= TIPS_FROM_DAY : tipsOn
}

export function dueCoachRequests<C extends CoachBase>(windows: readonly CoachWindow<C>[], ctx: C): CoachRequest[] {
  return windows
    .filter((window) => admitted(window.kind, window.order, ctx) && window.when(ctx))
    .map((window) => ({
      ...window.request(ctx),
      id: typeof window.id === 'string' ? window.id : window.id(ctx),
      order: window.order,
      kind: window.kind,
    }))
}

const tourProgress = ({ t, step }: CoachBase) => t('coach.tourProgress', { step, total: TOUR_STEPS })

const homesTip = ({ t }: HomeCoachContext) => ({
  tap: 'press' as const,
  steps: [{ target: 'home-avatar', title: t('tip.title'), text: t('tip.homes') }],
})

const revealProduct = ({ expandSection }: HomeCoachContext, product: Product) => () => expandSection(product.section_id)

/** Шаги обучения 1, 2, 4, 5, советы по функциям и по привычкам. */
export const HOME_WINDOWS: readonly CoachWindow<HomeCoachContext>[] = [
  {
    id: 'tour-1',
    order: 1,
    kind: 'tour',
    when: ({ sections, products }) => sections.length > 0 && products.length === 0,
    request: (ctx) => ({
      tap: 'press',
      progress: tourProgress(ctx),
      steps: [{ target: 'add-product', text: ctx.t('coach.addFirst') }],
      onDone: () => completeTourStep(1),
    }),
  },
  {
    id: 'tour-2',
    order: 2,
    kind: 'tour',
    when: ({ plus }) => plus !== undefined,
    request: (ctx) => ({
      reveal: revealProduct(ctx, ctx.plus!),
      // Продукт и плюс касание в вырезе только листает: иначе продукт «закончился» бы,
      // плюс сменился бы минусом, и второй шаг показал бы не то. Вкладку — нажимает.
      tap: 'next',
      progress: tourProgress(ctx),
      steps: [
        { target: `item-${ctx.plus!.id}-main`, title: ctx.t('coach.markOutTitle'), text: ctx.t('coach.markOut') },
        {
          target: `item-${ctx.plus!.id}-toggle`,
          title: ctx.t('coach.plusTitle'),
          text: ctx.t(ctx.colorSafe ? 'coach.plusSafe' : 'coach.plus'),
        },
        { target: 'tab-shopping', text: ctx.t('coach.shoppingTab'), tap: 'press' },
      ],
      onDone: () => completeTourStep(2),
    }),
  },
  {
    id: 'tour-4',
    order: 4,
    kind: 'tour',
    when: ({ row }) => row !== undefined,
    request: (ctx) => ({
      reveal: revealProduct(ctx, ctx.row!),
      tap: 'none',
      progress: tourProgress(ctx),
      // Мышью свайпа нет: на компьютере шаг показывает карандаш и крестик на самой строке.
      steps: [
        ctx.hoverActions
          ? { target: `item-${ctx.row!.id}-row`, text: ctx.t('coach.hoverActions'), motion: 'actions' }
          : { target: `item-${ctx.row!.id}-row`, text: ctx.t('coach.swipe'), motion: 'jiggle' },
      ],
      onDone: () => completeTourStep(4),
    }),
  },
  {
    id: 'tour-5',
    order: 5,
    kind: 'tour',
    when: ({ sections }) => sections.length > 0,
    request: (ctx) => ({
      tap: 'next',
      progress: tourProgress(ctx),
      steps: [
        { target: 'new-section', text: ctx.t('coach.newSection') },
        { target: `section-edit-${ctx.sections[0].id}`, text: ctx.t('coach.editSection') },
      ],
      onDone: () => completeTourStep(5),
    }),
  },
  // Приглашение — сразу после обучения.
  {
    id: 'invite',
    order: 10,
    kind: 'offer',
    when: ({ canInvite }) => canInvite,
    request: ({ t, invite }) => ({
      tap: 'none',
      steps: [{ title: t('coach.inviteTitle'), text: t('coach.invite') }],
      actions: [{ label: t('coach.later') }, { label: t('coach.inviteAction'), primary: true, run: invite }],
    }),
  },
  {
    id: 'feature-drag-products',
    order: 11,
    kind: 'feature',
    when: ({ row, products }) => row !== undefined && products.length >= DRAG_PRODUCTS_AT,
    request: (ctx) => ({
      reveal: revealProduct(ctx, ctx.row!),
      tap: 'none',
      steps: [{ target: `item-${ctx.row!.id}-row`, title: ctx.t('tip.title'), text: ctx.t('coach.drag'), motion: 'lift' }],
    }),
  },
  {
    id: 'feature-drag-sections',
    order: 12,
    kind: 'feature',
    when: ({ sections }) => sections.length >= DRAG_SECTIONS_AT,
    request: ({ t, sections }) => ({
      tap: 'none',
      steps: [{ target: `section-${sections[0].id}`, title: t('tip.title'), text: t('coach.dragSections') }],
    }),
  },
  {
    id: 'feature-search',
    order: 13,
    kind: 'feature',
    when: ({ searchShown }) => searchShown,
    request: ({ t }) => ({
      tap: 'press',
      steps: [{ target: 'search', title: t('tip.title'), text: t('coach.search'), motion: 'shake' }],
    }),
  },
  {
    id: 'tip-one-off',
    order: 101,
    kind: 'tip',
    when: ({ events, now }) => oneOffDue(events.oneOffDeletedAt, now),
    request: ({ t }) => ({
      tap: 'none',
      steps: [{ target: 'tab-shopping', title: t('tip.title'), text: t('tip.oneOff') }],
    }),
  },
  // У каждого давно закончившегося продукта свой совет: «Оставить» про «Кетчуп» не значит,
  // что не нужно спросить про «Горчицу».
  {
    id: ({ stale }) => `tip-stale-${stale?.id}`,
    order: 102,
    kind: 'tip',
    when: ({ stale }) => stale !== undefined,
    request: (ctx) => ({
      reveal: revealProduct(ctx, ctx.stale!),
      tap: 'none',
      steps: [
        {
          target: `item-${ctx.stale!.id}-row`,
          title: ctx.t('tip.title'),
          text: ctx.t('tip.stale', { name: ctx.stale!.name, count: weeksSince(ctx.stale!.updated_at, ctx.now) }),
        },
      ],
      actions: [
        { label: ctx.t('tip.keep') },
        { label: ctx.t('common.delete'), primary: true, run: () => ctx.deleteProduct(ctx.stale!) },
      ],
    }),
  },
  {
    id: 'tip-account',
    order: 103,
    kind: 'tip',
    when: (ctx) =>
      accountTipDue({
        anonymous: ctx.anonymous,
        googleAvailable: ctx.googleAvailable,
        appleBrowser: ctx.appleBrowser,
        opens: ctx.events.opens,
        days: ctx.days,
        products: ctx.products.length,
      }),
    request: ({ t, appleBrowser, installMethod, signIn }) => ({
      repeatDays: ACCOUNT_REPEAT_DAYS,
      tap: 'none',
      steps: [
        {
          title: t('tip.title'),
          text: !appleBrowser
            ? t('tip.accountDevice')
            : installMethod === 'ios'
              ? t('tip.accountSafari')
              : t('tip.accountBrowser'),
        },
      ],
      actions: [
        { label: t('tip.noRemind'), run: () => markCoachSeen('tip-account') },
        { label: t('auth.google'), primary: true, run: signIn },
      ],
    }),
  },
  // Карточка установки под входом есть не у всех (в демо входа нет). На iPhone и iPad без аккаунта
  // не зовём: у приложения с экрана «Домой» своё хранилище — сначала «Не потерять дом».
  {
    id: 'tip-install',
    order: 104,
    kind: 'tip',
    when: ({ installMethod, appleBrowser, anonymous }) =>
      installMethod !== undefined && installMethod !== 'none' && !(appleBrowser && anonymous),
    request: ({ t }) => ({
      tap: 'none',
      steps: [{ title: t('tip.title'), text: t('tip.install') }],
      actions: [{ label: t('coach.later') }, { label: t('tip.installHow'), primary: true, run: () => openSheet({ type: 'install' }) }],
    }),
  },
  {
    id: 'tip-crowded',
    order: 106,
    kind: 'tip',
    when: ({ crowded }) => crowded !== undefined,
    request: ({ t, crowded }) => ({
      tap: 'none',
      steps: [
        {
          target: `section-${crowded!.section.id}`,
          title: t('tip.title'),
          text: t('tip.crowded', { name: crowded!.section.name, count: crowded!.count }),
        },
      ],
      actions: [
        { label: t('common.ok') },
        { label: t('section.newTitle'), primary: true, run: () => openSheet({ type: 'add-section' }) },
      ],
    }),
  },
  {
    id: 'tip-minimal',
    order: 107,
    kind: 'tip',
    when: ({ products, minimal }) => products.length >= MINIMAL_AT && !minimal,
    request: ({ t }) => ({
      tap: 'none',
      steps: [{ title: t('tip.title'), text: t('tip.minimal') }],
      actions: [{ label: t('common.ok') }, { label: t('tip.turnOn'), primary: true, run: () => setMinimal(true) }],
    }),
  },
  {
    id: 'tip-mark-early',
    order: 108,
    kind: 'tip',
    when: ({ events }) => events.quickBuys >= QUICK_BUYS_FOR_TIP,
    request: ({ t }) => ({ tap: 'none', steps: [{ title: t('tip.title'), text: t('tip.markEarly') }] }),
  },
  // Совет один, повода два: домов стало два — сразу, как предложение; дом один, но обжит — обычный совет.
  {
    id: 'tip-homes',
    order: 14,
    kind: 'offer',
    when: ({ supabase, homes }) => supabase && homes >= 2,
    request: homesTip,
  },
  {
    id: 'tip-homes',
    order: 109,
    kind: 'tip',
    when: ({ supabase, homes, days, products }) =>
      supabase && homes < 2 && homeSettled({ days, products: products.length }),
    request: homesTip,
  },
]

/** Шаг 3 обучения и совет переставить список в порядке магазина. */
export const SHOPPING_WINDOWS: readonly CoachWindow<ShoppingCoachContext>[] = [
  // Касание на шаге 2 только листает, и человек часто приходит в пустые «Покупки»: тогда шаг —
  // одним вырезом на «Добавить», а про галочку — словами.
  {
    id: 'tour-3',
    order: 3,
    kind: 'tour',
    when: () => true,
    request: (ctx) => ({
      tap: 'next',
      progress: tourProgress(ctx),
      steps:
        ctx.entries > 0
          ? [
              { target: 'shopping-toggle', text: ctx.t('coach.buy') },
              { target: 'shopping-add', text: ctx.t('coach.shoppingAdd') },
            ]
          : [{ target: 'shopping-add', text: ctx.t('coach.buyLater') }],
      onDone: () => completeTourStep(3),
    }),
  },
  {
    id: 'tip-shop-order',
    order: 105,
    kind: 'tip',
    when: ({ entries, events }) => entries >= SHOP_ORDER_AT && !events.shoppingReordered,
    request: ({ t }) => ({
      tap: 'none',
      steps: [{ target: 'shopping-list', title: t('tip.title'), text: t('tip.shopOrder') }],
    }),
  },
]
