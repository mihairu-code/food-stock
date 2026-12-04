# Changelog

## 1.11.0 — 2026-12-05

- Sheets open straight onto the keyboard on iPhone: while `showModal()` runs the content is
  `inert`, then the first field is focused with `preventScroll` (`focusField`). A tap on a
  sheet field with the keyboard closed is focused the same way (`useFocusFieldOnTap`).
- Android: with the VirtualKeyboard API, fields in sheets and in `[data-keyboard-overlay]`
  get `overlaysContent`; the sheet stands on the `geometrychange` height (`overlayReading`).
- iOS notes: the `showModal()` focus scroll and the Android overlay.

## 1.10.3 — 2026-12-05

- `vercel.json`: the rewrite to `index.html` skips `/assets/`, so a file missing after a deploy
  gets 404 instead of the app page (the "style with MIME type text/html" console error).
- Files under `/assets/` are cached for a year (`immutable`); `index.html` is unchanged.

## 1.10.2 — 2026-12-05

- Switching homes resets what belonged to the previous one: the open sheet closes, the search
  closes, the remembered tab positions are forgotten and the screen opens at the top
  (`scope` in `useTabScrollMemory`, `scrollPageTo` in `scrollLock`).
- Page freezes nest; `AuthGate` applies only the latest user lookup; the keyboard re-measure
  timer runs only with a touch screen; `useCoachPlacement` uses `useEffectEvent`.

## 1.10.1 — 2026-12-04

- "No homes yet" screen: a person with no own homes who left, or was removed from, their only
  home gets one card — create a home ("Our home") or join with a link — instead of a quietly
  created empty home. The `home-stock:last-home-left` marker tells this from the first launch;
  an owner's "Clear home" is unchanged.
- The "Leave home" confirmation for the only home says what happens next.
- `useSelectHousehold` lets `useCreateHousehold` and `useJoinByLink` work without an open home.

## 1.10.0 — 2026-12-04

- Homes menu: a link button left of "+" stretches into a "Join with a link" field (the
  placeholder fits the width; "×" collapses it without closing the menu). The "+" label is
  "Add"; minimal view hides the menu labels.
- Limits: three own homes hide "+", five homes in all hide the link button too. Migration
  0023 adds the five-homes limit to `create_household` and `join_household`
  (`memberships:5`).
- Homes are reordered by dragging in the menu; the order is per member in the database
  (`household_members.sort_order`, `reorder_households`). Dropping a home on the avatar,
  which turns into a trash can, leaves it, leaves it with an heir, or deletes it.
- Shared `useJoinByLink`; leave and delete hooks take any home.

## 1.9.0 — 2026-12-04

- Ten accents: forest, petrol, slate, coral and mustard added, teal removed. A stored `teal`
  becomes `petrol` (`RETIRED_ACCENTS` in `appearance.ts`, the same swap in `index.html`
  before the first paint; its CSP hash in `vercel.json` updated).
- The accent circles in the settings are a sideways-scrolling strip with a fading right
  edge; the picked circle is centred on open.
- Accent palette and the rules for a new accent in `docs/design/style-guide.md`.

## 1.8.6 — 2026-12-04

- Install from the settings and from a tip: the install card (`features/install-app`, now
  with the icon tiles) stands on the welcome screen, in "Settings → App" instead of the icon
  row, and in a sheet from the "Install the app" tip (day three; on iPhone and iPad in a
  browser only with an account).
- Getting started: step 3 with an empty Shopping tab lights "+ Add" and explains the tick
  in words; windows on an item in a collapsed section expand it and wait for the row; a
  window that can't be shown gives way to the next one. On a computer with a mouse there is
  no row swipe, and step 4 shows the hover pencil and cross.
- Tips: feature tips at most once every 4 hours (`home-stock:feature-last`); "Homes menu"
  right away with a second home; an undone deletion isn't a one-off purchase; deadlines
  follow an hourly coach clock; the sections tip mentions collapsing.
- An invite link opened in an already open tab joins the home (`hashchange`); "device
  language" follows `languagechange`.

## 1.8.5 — 2026-12-02

- Choosing which homes to keep after Google sign-in is confirmed in the app's sheet
  ("Keep “…”?", what happens to the other home, Cancel and Keep this one) instead of the
  browser's `window.confirm`. The screen renders `ConfirmSheet` itself, since `SheetHost`
  isn't mounted before the app layout.
- Code cleanup after the audit, no behaviour change: all getting-started and tip windows in
  one registry (`features/tips/model/coachRegistry.ts`, the invite window gets the `offer`
  kind); `shared/lib/storage.ts` instead of try/catch around `localStorage` in 15 files;
  `DAY_MS`, the one-off threshold, `isAppleBrowser` and `useNewInviteLink` in one place each;
  one-off settings rows and install pictures merged into their parents (−12 files); unused
  `WelcomePage` prop and public exports removed.

## 1.8.4 — 2026-12-02

- Install card on a computer: the toggle always reads "How to install on {device}" (Mac,
  Windows or your computer), with or without the Install button. The lead names the device:
  the Dock and Launchpad on a Mac, the Start menu and taskbar on Windows. The Install button
  stays while the system window is open and goes after the answer (the browser event is
  single-use); a new `beforeinstallprompt` brings it back.
- Adding from a section ("+ Add an item to …") no longer asks for the section: the sheet
  names it in the description. The header button, editing and adding from an empty search
  keep the picker.
- Removing a home product from the shopping list (swipe "Remove" or the cross) marks it as
  run out: `{ is_available: false, to_buy: false }`. Before, an item still at home became
  "at home", the same as ticking it as bought. The toast says it ran out and left the list.

## 1.8.3 — 2026-12-01

- Getting started: the spotlight follows its element while the window is open. On an
  iPhone the swipe step lit the section heading above the product: freezing the page moved
  the row, and the cutout stayed where it was measured.
- "Go through getting started again" asks first: "Getting started will begin again. Are
  you sure?" with Cancel and Yes. `ConfirmSheet` gets a plain (non-red) button for actions
  that are only worth asking about.

## 1.8.2 — 2026-12-01

- The koi appear after loading: while a loading screen is up the background is plain,
  then the pond fades in over 0.6 s and stays (`pondHold`, decision 0025).

## 1.8.1 — 2026-12-01

- Header: the screen heading on the left (the home's name on the main screen), the home
  avatar on the right; "N members" above, or "Home · N members" on other tabs.
- Homes menu: a veil in the background colour slides down, other homes slide out to the
  left, "+" drops below the avatar; labels only when they fit (`useMenuFit`). The menu
  closes on outside tap, scroll, swipe, wheel and Escape (`useCloseOnOutside`). No more
  translucent layer that lit up the dark theme. Decision 0027 updated.
- Data and privacy page: a back arrow to Settings; the arrow and language row sticks to
  the top.
- No white flash between the app and the Data and privacy page: `@view-transition` on both
  sides, the app's `theme-color` on the static pages, the page opens in the same window in
  the installed app.
- An about page (`/about`, four languages, no scripts) as the Google consent screen home
  page, named Stockki; the Search Console verification file.

## 1.8.0 — 2026-12-01

- Removing an extra home and a homes menu — decision 0027. Migration `0022`:
  `delete_household` (owner only; the audit log records it through the 0016 triggers) and
  `leave_household(home, heir)`, where the owner picks the heir.
- Settings → Home & members: "Delete home for everyone", "Delete home" (alone, with
  another home) and "Clear home" (alone, last home); the owner picks the heir when leaving.
- A homes menu from the header avatar: other homes slide out to the right, "+" drops down
  (or right when there are no others) and opens a "New home" sheet; three own homes give
  the limit toast without a request. The home switch in Settings is gone.
- Header: "Name · N members" on top and the avatar under it; the "At home" heading is for
  screen readers only.
- A neutral toast when a home leaves the list; a `tip-homes` tip on the avatar.

## 1.7.0 — 2026-12-01

- Hardening before the launch — decision 0026. Migrations `0015`–`0021`: nightly cleanup of
  expired merge tickets and links, `private.audit_log` (ids and times, 90 days), limits
  per home (30 sections, 300 products, 30 manual items, 20 live links; 3 own homes) with
  code `LM429`, `delete_my_account` and a trigger that tidies a home after any member
  leaves, member emails no longer stored, `created_by` set by the database, new functions
  and tables closed by default.
- "Delete account and data" in Settings → Account; a "Data and privacy" page at
  `/privacy` in four languages (`public/privacy.html`).
- An error boundary over the app and around each tab instead of a white screen.
- Realtime listens only to the user's homes; foreign deletes are dropped by key.
- Signing out erases the person's keys from `localStorage` (`personOnDevice.ts`).
- Limit toasts instead of "couldn't save" (`BackendError`, `limitMessage`).
- CSP `connect-src` narrowed to the app's Supabase project; patch updates of packages.

## 1.6.0 — 2026-11-30

- The koi pond: five pixel koi (kohaku, tancho, sanke, showa, ogon) swim under the
  content on every screen — `shared/lib/pond` (flock, raster, painting, frame loop),
  one `KoiPond` canvas in `App`, palette in `--koi-*` tokens at 65 % of the demo. 30 fps,
  20 when a frame takes over 3 ms, paused on a hidden tab, one still frame with
  "Reduce motion"; the flock's seed is kept on the device. In the installed app the pond
  goes away (plain background) on a low battery (20 %, not charging; Chrome) or in power
  saving (browser frames cut to 30 a second, as on iPhone) — `lowPower.ts`, `useLowPower`.
- Glass cards: 50 % `--paper` with a blur underneath, transparent rows that stay glass
  while swiped (the button strip shrinks to zero, no edge under a bouncing row), a glass drag ghost; a solid-rim halo keeps 4.5:1 for text on the
  background and in cards. The light-theme "in stock" dot is gone entirely.
- "Background" setting next to "Theme": koi (default), dots as in v1.5.1, or plain —
  `data-background` set by `appearance.ts` and before launch by `index.html`
  (CSP hash updated). Decision 0025.
- Swiping a row with a mouse leaves its buttons open again: the click a mouse sends after
  the drag no longer closes the row it just opened (`SwipeRow`, `onClickCapture`).

## 1.5.1 — 2026-11-29

- A field error focuses the field at once in the tap handler (the iPhone keyboard opens),
  cursor at the end; the invite link is selected whole (`useFieldError`, `fieldFocus`).
- The orange focus outline shows only after Tab on a computer (`data-input="keyboard"`,
  `inputModality`); fields show focus with a thicker accent border instead.
- Swipe buttons no longer vanish when a row is swiped again during the bounce
  (`swipeReveal`, fake-clock test).
- Settings: the "Sections" row and its page are gone (sections are managed on Home);
  Home and Members are one "Home & members" block; the version is centred on the
  background below all the settings.
- The root font is capped so 16rem always fit across the screen: a large browser font
  no longer pushes the header and sheet buttons past the edge on narrow phones.

## 1.5.0 — 2026-11-29

- Feedback in the settings: "Report a problem" opens `FeedbackSheet` — bug (default) or
  idea, a message, an optional contact, and the snapshot that goes with it shown before
  sending (version, language, display settings, device, screen, counts; no names).
  Migration `0014` (`private.feedback`, `public.send_feedback`, five a day) — decision 0024.
- "Version 1.5.0" in the settings: `package.json` carries the version, `APP_VERSION`
  comes from it at build time, a test keeps it equal to the top of this changelog.

## 1.4.2 — 2026-11-28

- The tip about dragging items comes from seven items instead of three.

## 1.4.1 — 2026-11-28

- Hint windows bring their element to the middle of the screen at once, on open and on
  every "Next" (the smooth scroll didn't finish on iPhones and left the window off screen).
- Tour windows point at the first item of the first expanded section, not the newest one;
  collapsed sections are a shared store.
- A finished tour stays finished even if a later version has fewer steps.

## 1.4.0 — 2026-11-28

- Getting started: five spotlight windows in a row (`CoachHost`, `CoachWindow` on
  `<dialog>`, `placeCoach`, `tour.ts`) — add an item; the item, the plus and the Shopping
  tab; the tick and "+ Add" in Shopping; the swipe; "New section" and the section pencil.
  The counter is the step; windows close only by their button; everyone goes through it,
  "Go through getting started again" restarts it — decision 0023.
- Ready-made sections on an empty home with multi-select and "Your own section"
  (`SectionSheet` pick mode).
- Feature tips after the tour (rearranging items and sections, search, invite), at most
  one a minute; habit tips 1–8 from the third day, at most once a day.
- Settings: "Getting started and tips" with the tips switch; the hints switch and the
  "How to mark", "Smart list" and account paragraphs are removed; the first plus gets a
  longer toast about the orange dot, once.

## 1.3.2 — 2026-11-27

- Splash in `index.html`: the theme background and a loading picture show before the
  app's script arrives; the first full-screen loading note continues it without a pause.
- The loading picture is random each time (fridge, shelves, list), never twice in a row.

## 1.3.1 — 2026-11-27

- "Leave home" in the settings (`public.leave_household`, migration `0013`, decision 0022);
  the longest-standing member becomes the owner; a lone member can't leave.
- A removed member is told "You were removed from “…”" instead of silently getting a new
  empty home.
- iPhone / iPad in a browser without an account: the settings suggest signing in with
  Google before adding the app to the Home Screen.
- No two sections with the same name; names compare `ё` as `е`.
- Loading pictures in `StatusNote` (fridge, shelves, list), shown after 300 ms.
- `localStorage` access wrapped in `try`; collapsed sections forget deleted ones.

## 1.3.0 — 2026-11-23

- No more staple / one-off products: anything that runs out goes on the shopping list
  by itself; the "keep at home" checkboxes, `StapleCheckbox` and the staple / one-off
  row captions are gone. `kind` stays in the database for older versions; new products
  are written as `staple`, migration `0012` turns every `one_off` into `staple`.
- Stock dot position setting: icon right, icon left or after the name (`data-dot-place`).
- Row captions: "At home" / "On the list · still home"; minimal view setting (no captions,
  52px rows, `data-minimal`).
- Demo set: three sections of 8 products with all four states.
- The app icon is chosen in the install card on the welcome screen; settings show the
  picker only in a browser; "Copy app link" removed; `features/choose-app-icon`,
  `isStandalone()`.

## 1.2.0 — 2026-11-23

- Home search: a round search button right of the tab bar (Home, 20+ products) stretches
  into a field above the keyboard; `ё` = `е`, Latin diacritics ignored, highlighted
  matches, "Add «…»" when nothing is found; `features/home-search`.
- Tab buttons sized from the app column (44px to 3.625rem), so the row fits at any width
  and browser font; `data-keyboard-anchor` in `keyboard.ts`.

## 1.1.0 — 2026-11-23

- Orange stock dot for products still at home but on the shopping list ("Still home · on
  the list"), on Home and in the shopping list; `stockState`, `data-stock`.
- "Not by colour alone" setting: dot shapes and an Okabe–Ito palette, applied before the
  first paint (`home-stock:color-safe`).

## 1.0.0 — 2026-11-20

- One name, one thing: home products win over manual items with the same name; buying
  merges twins under one undo.
- Empty placeholder while dragging, smoother sorting and drop.
- Semantic markup and shared `RowText`; `AuthScreen`, `useDragDraft`, `useNameWithIcon`.
- Code style conventions in CONTRIBUTING; `--white` token.
- README with screenshots.

## 0.11.0 — 2026-11-19

- Choose the app icon in settings (seven icons, a manifest per icon).
- "Copy app link" next to it; shared `copyLink` for invites and the app link.

## 0.10.0 — 2026-11-18

- Delete with undo: delayed request, "Undo" in the toast; also for removing from the list
  and for buying a home product.
- Long swipe deletes; growing delete button, bounce, rounded swipe buttons, no dividers.
- Desktop hover actions moved left of the main button; icon-only buttons.
- Pull a sheet down from a text field; sheet focus rules; section tiles don't shift.
- Sheet above the keyboard fixed for the Home Screen app (viewport offset subtracted once).
- Last visit tracking (migration `0010`) and daily cleanup of inactive anonymous users
  (migration `0011`, `pg_cron`).

## 0.9.0 — 2026-11-17

- Edit products and manual items (migration `0009`: renaming keeps the place in the list).
- Swipe opens Edit and Delete; one open row at a time; pencil and cross on desktop hover.
- Duplicate name warning with a shaking field.
- Feature-Sliced Design structure with a boundaries test.
- Styles split by layer, rem scale and design tokens.
- Realtime rows patched into the cache; Home and Shopping stay mounted, each keeps its scroll.
- Security headers and CSP on Vercel; desktop checkbox fix.

## 0.8.0 — 2026-11-15

- Install guide on the welcome screen: steps for iPhone/iPad, Android, Chrome/Edge on
  desktop and Safari on Mac, each with a drawn scheme of the system UI.
- Native install button where the browser supports `beforeinstallprompt`.
- Global `prefers-reduced-motion` rule.
- Docs: iPhone notes, CONTRIBUTING.

## 0.7.0 — 2026-11-15

- Accent colors; theme and accent applied before the first paint.
- Home name and emoji avatar (migration `0008`), member photos from Google.
- Sections screen in settings; home switcher for several homes.
- Section tiles instead of the native select; "Don't add home" for manual purchases.
- Emoji panel instead of the system emoji keyboard.
- First-days hints with a settings toggle.
- `FormSheet` / `NameIconFields` for every form; lighter swipe with flick and collapse.
- Press feedback on iPhone; wide rows dim only when pressable as a whole.
- Sheet above the keyboard computed only from the current visual viewport; compact
  form while the keyboard is open; safer backdrop taps.

## 0.6.0 — 2026-11-13

- Drag and drop on dnd-kit: products within and between sections, sections, the shopping
  list (migrations `0006`, `0007`). Keyboard and screen reader support.
- Haptics on Android while dragging.
- Dotted background, glass buttons, home name and member initials in the header, no pinch zoom.
- Sheet stays above the iOS keyboard; scroll lock and swipe down to close.
- Dropped row no longer jumps back for a frame.

## 0.5.0 — 2026-11-12

- Mutations moved into `data/hooks`; `useAction` for one-off actions; `notify()` toasts.
- One `SheetHost` renders every sheet; screens call `openSheet()`.
- One component per file; settings split into groups; shared form and settings components.
- Startup: last launch snapshot, home data requested in parallel, preconnect, vendor chunks.

## 0.4.0 — 2026-11-11

- `to_buy` flag independent of stock (migration `0005`, trigger for older clients).
- Stock dot on the product icon, "+ / −" to put on or take off the list.
- Shopping shows "still at home" / "ran out"; swipe removes without buying.
- One-off products can run out.
- Floating tab buttons with a shopping counter.
- i18n: Russian, English, Japanese, Vietnamese; plural forms, dates, language picker.
- Emoji suggestions in all four languages.
- Sign out for Google accounts; Google always shows the account picker.

## 0.3.0 — 2026-11-10

- Optional Google sign-in: a welcome screen for new visitors, a button in settings.
- Merging the device's anonymous user into the account via a one-time ticket.
- A choice screen when both the device and the account have homes with data.
- Device labels and account emails for members (`sync_profile`).
- Invite links survive the redirect to Google.

## 0.2.0 — 2026-11-10

- No sign-up: an anonymous user and a home are created on first launch.
- One-time invite links (7 days, stored as a hash), revoke, join by pasting a link.
- Member display names; the owner can remove members.
- Emoji suggestions by product name.
- Optimistic updates with rollback and toasts; client-generated ids.
- Memoized rows, batched realtime refetch, screen and section transitions.
- Vercel config; demo mode for automated browsers; `noindex`.
- Email sign-in and email invites removed.

## 0.1.0 — 2026-11-08

First working version (MVP).

- Custom sections: create, rename, delete (a non-empty one only after confirmation).
- Staple and one-off products with emoji and a stock mark.
- Shopping list built from staples that ran out plus manual items.
- "Bought" on a manual item asks for a section and can make it a staple.
- Swipe to delete, with a button for keyboard and screen reader users.
- Light and dark theme.
- Supabase: schema with row level security, email code sign-in, a shared home,
  email invites, live sync between members.
- PWA: manifest, icons, cached app shell.
- Demo mode in `localStorage` when Supabase isn't configured.
