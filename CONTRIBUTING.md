# Contributing

Notes for whoever touches this code next — mostly for me in a month. [По-русски](CONTRIBUTING.ru.md)

## Before saying "done"

```bash
npm test
npm run lint
npm run build
```

All three. Then check the change in the browser in demo mode (no Supabase keys — data
lives in `localStorage`). If it touches sheets, forms or gestures, check it on a phone,
in the app opened from the Home Screen — see [iPhone notes](docs/en/ios-notes.md).

## Code

- **Layers (FSD).** A layer imports only lower layers, slices of one layer don't know
  each other, from outside a slice is reached through its `index.ts`.
  `src/app/fsdBoundaries.test.ts` fails on a violation.
- **One file — one component.** Hooks and functions go to `model/` or `lib/`.
- **Imports from the root via `@/`** and through a slice's public API
  (`@/entities/product`); inside a slice — relative.
- **Reuse, don't re-layout.** A form in a sheet is `FormSheet`; name with icon is
  `NameIconFields`; section choice is `SectionPicker`; a settings row is `SettingRow` /
  `SettingSelect` / `SettingToggle`; a draggable row is `SortableRow`; swipe to delete
  is `SwipeRow`. The same element should look the same everywhere.
- **Sheets** are rendered only by `SheetHost`. A screen calls `openSheet({ type: … })`.
  A new sheet: a component in `features/…`, a variant in `SheetRequest`
  (`shared/ui/sheet/sheetStore.ts`), a line in `app/sheets/SheetHost.tsx`.
- **Toast** — `notify('key', params)`; it's a function, not a hook.
- **Mutations** live in `entities/*/api` together with the error toast and cache
  refetch. A component only calls `mutate`. Home data is edited through
  `useHomeMutation` (optimistic, strictly in order).
- **A new storage method** goes into `shared/api/backend.ts`, both implementations and
  the tests (`src/app/homeFlows.test.ts`).
- **Styles** — a file next to its layer, imported in `app/styles/index.css`. Sizes in
  `rem` from the scales in `tokens.css`; `px` only for borders, shadows and outlines.
  The layout must fit 16rem: the root font is capped so that at least 16rem fit across
  the screen (`tokens.css`), so a screen that fits at 320 with a 125% font fits every
  screen and font size. Check new screens and sheets there.
- **Texts** — a key in `ru.ts` and the same keys in the other three dictionaries,
  otherwise `i18n.test.ts` fails.
- **Colors** — only through variables (`--accent`, `--paper`, `--ink`…); theme and
  accent are the `data-theme` and `data-accent` attributes on `<html>`.
- Comments explain "why", not "what". No `console.log`.

## Code style

There's no formatter — the style holds on the conventions below. Write new code the way
the neighbouring code in the same layer is written.

- **Look:** 2 spaces, no semicolons, single quotes, a trailing comma in multiline lists,
  parentheses around an arrow function's parameter.
- **Named exports only.** The single exception is `App` for `main.tsx`. A list row in
  `memo` is `export const ProductRow = memo(function ProductRow(…) {…})` — with the name
  inside, so it shows in React DevTools.
- **Props:** more than three or with explanations — an `interface …Props` right above the
  component with `/** … */` on fields; two or three obvious ones — inline type in the
  parameters. An optional flag gets its default in the destructuring.
- **Types:** `import type` (with `verbatimModuleSyntax`), no `enum` or `namespace` —
  string unions and `as const`. Database record fields stay `snake_case` as in the
  tables; everything else is `camelCase`.
- **Module constants** — `UPPER_SNAKE_CASE` at the top of the file, with a comment on
  where the number comes from.
- **File names:** a component — `PascalCase.tsx` after the component; a hook — `useX.ts`;
  other modules — `camelCase.ts` by meaning; styles — `camelCase.css` next to them; a
  test — `name.test.ts` next to the module. An entity's `api/` is one file,
  `<entity>Api.ts`, with all its queries and mutations.
- **Slice folders:** `ui/` components, `model/` rules and state hooks, `api/` queries and
  mutations, `lib/` small helpers. `index.ts` exports only what's needed outside.
- **State in markup — a `data-*` attribute**, not a class: `data-open`, `data-stock`.
  A modifier class only for a permanent look: `btn subtle`.
- **Buttons:** every one has `type="button"`; an icon-only button has an `aria-label`
  from the dictionary; icons are `lucide-react`, decorative ones `aria-hidden`.
- **`useEffect` only to talk to the outside world:** DOM, subscriptions, timers, storage.
  A derived value is computed during render.
- **`localStorage`:** a key constant like `'home-stock:some-name'` at the top of the
  module; reads and writes in `try` — private mode throws.
- **Colors** only through variables, a color that's the same in both themes too
  (`--white`). A raw color is fine only in shadows and in `::backdrop` (older iOS doesn't
  see page variables there).

## What must not break

For a while the old version keeps running on phones against the same database.

- **Migrations only add.** Don't drop or rename tables, columns, functions; don't change
  the parameters of existing RPCs — add a new function.
- **Migration first, deploy second.** The app asks for the new columns.
- **Don't rename the `home-stock:*` keys** in `localStorage` (session, home, name,
  language, theme, accent, hints).
- **No `React.lazy` and no dynamic `import()`** — see
  [decision 0004](docs/en/decisions/0004-safe-updates.md).
- **Changing the shape of home data** — bump `VERSION` in `shared/api/snapshot.ts`.
- **Data access only through RLS.** A new table without a policy is a hole.

## Branches and deploys

Vercel builds the app straight from GitHub.

- **Work happens in a branch:** `feat/<feature>`, `fix/<what>`, `refactor/<what>`,
  `chore/<what>` for the repository and dependencies, `docs/<what>`. A finished branch is
  merged into `main`. Coming back to the same feature with fixes — a new
  branch with the same name and the next version: `feat/drag-and-drop-v2`, then `-v3`.
- **Any branch except `main` gets a preview.** Previews have no Supabase keys, so they
  run in demo mode and never touch the real database.
- **A push to `main` is a production deploy.** With a migration the order is: branch →
  check on the preview → migration on the database → merge into `main`.

## Docs

A notable decision gets a short record in `docs/*/decisions` (context, options, decision,
consequences). Each release gets notes in `docs/*/releases` and a line in
`CHANGELOG.md`. Russian and English are kept in sync.
