# 0027. An extra home can be removed; homes switch from the avatar

**Status:** accepted · December 2026

## Context

There was no way to get rid of an extra home. A person joined someone else's home by link,
or merged with a Google account, and their own home, where they were the only member and
already had products, stayed in the list forever. An empty home disappears on its own when
joining by link (0003), but a lived-in one stays. The last member may not "Leave home"
(0022), and nobody had the right to delete a home. There was also no way to create another
home: `create_household` was called only on first launch. Homes were switched with a
dropdown in Settings.

Three roles were discussed: a member, the owner of a shared home, and the only member, who
is always the owner. Options for the only member:

1. Let them "Leave home" if they have another home.
2. A separate delete-home function for the owner.
3. Nothing for the last home: leaving for good is what "Delete account" is for.

For the last home, deleting is the same as clearing: the app doesn't work without a home
and would create a new one right away. So the action is called "Clear home" there.

## Decision

**Database** (migration 0022):

- `public.delete_household(p_household_id)`: owner only, otherwise `42501`. It cascades
  through sections, products, shopping items, links and member rows. The 0016 triggers
  write `household_deleted` with the owner as actor and a `member_deleted` for every member
  to `private.audit_log`.
- `public.leave_household(p_household_id, p_heir default null)` replaces the 0013
  function. A leaving owner names the heir. Without one, as before, the member who has
  been in the home longest becomes the owner. Only the owner can name an heir, and the heir
  must be another member of the same home. The three-own-homes limit doesn't apply to the
  heir: it limits creation only.
- Granted to `authenticated` only, `security definer` with an empty `search_path`.

**App:**

- In Settings → "Home & members", the owner sees one of three rows:
  - "Delete home for everyone" in a shared home. The confirmation names the home and the
    number of members and products.
  - "Delete home" when they're alone but have another home. The other home opens next.
  - "Clear home" when they're alone and it's their last home. After the delete, the app
    creates a new empty home with the ready-made sections screen. Old invite links stop
    working.
- "Leave home" for the owner of a shared home opens a sheet to pick the heir. The member
  who has been there longest is preselected.
- The "You were removed from…" toast is replaced with a neutral "“…” is no longer in your
  homes". The app can't tell a removed member from a deleted home.
- Header (since v1.8.1): the screen heading on the left, the home avatar on the right. On
  the main screen the heading is the home's own name, with "N members" above it. On other
  tabs the heading is the tab name, with "Home · N members" above it. So the main screen has
  its own heading without calling the tab "Home".
- A homes menu from the avatar (since v1.8.1, the "veil" variant). A veil in the background
  colour slides down from the top and hides the heading, the screen summary and "Add".
  Other homes' bubbles slide out of the avatar to the left with a spring, and "+" drops
  below the avatar. Labels show only if they fit at this screen width and number of homes
  (`useMenuFit`). Tapping a home opens it on this device only. Tapping the avatar again,
  tapping outside, scrolling, swiping or using the mouse wheel outside the menu, or Escape
  closes it. With "Reduce motion" the veil and the bubbles only fade in. In v1.8 the avatar
  sat on the left, the bubbles slid out to the right, and a translucent layer under the
  menu lit up the screen in the dark theme.
- "+" opens the same sheet as "Home name and avatar" and creates the home. With three own
  homes, the app shows the limit toast right away without asking the database. Since v1.10
  there's simply no "+" then — see "Addendum" below.
- The home switch in Settings is gone, so there is one way to switch.
- A new "Homes menu" tip highlights the avatar. It shows as soon as there are two homes,
  or from day 14 with 15 products. With a second home it is an offer (kind `offer`, order
  14): right after the tour, without waiting for day 3. With one settled home it is the last
  habit tip in the queue (`homeSettled`, order 109).
- In demo mode there is one home: the avatar still leads to Settings, and there are no
  delete rows.

**Tests** in `supabase/tests/security.test.ts`:

- the new functions are in the catalog;
- a stranger or a member can't delete the home, and a member can't name an heir;
- a solo home and a shared home are deleted, with the audit log;
- the heir is chosen, and a foreign heir is refused;
- the three-own-homes limit doesn't block the heir.

## Consequences

- Rollout order: migration 0022 first, then the app. The previous app version keeps
  working after 0022, because `leave_household` with one argument behaves as before.
- An owner can delete a shared home without the members' consent, and it can't be undone.
  The only safeguard is a confirmation that names the home, the members and the products.
- A change of owner isn't written to the audit log, the same as the automatic hand-over
  (0018).
- If creating the new home after "Clear home" fails, the usual "Couldn’t create the home"
  screen with "Retry" appears.

## Addendum (v1.10, December 2026): join by link, order and trash in the menu

Joining someone else's home with a pasted link was only possible from Settings, and at the
own-homes limit "+" led to a dead-end toast. The owner picked a separate button in the menu.

- **The link button** sits left of "+", labelled "By link" and "Add". Tapping it stretches it
  to the left into a "Join with a link" field, like the search magnifier. The placeholder is
  the longest one that fits whole ("Join with a link", "Paste link", "Link"). The round "×"
  inside an empty field, Escape and leaving the field collapse it; with text the same button
  is "→" and submits. The menu stays open. The joining logic is shared with the Settings
  sheet (`useJoinByLink`).
- **Limits.** At most three own homes (0017) and at most five in all (migration 0023:
  `create_household` and `join_household` answer LM429 with the hint `memberships:5`). With
  three own homes there's no "+"; with five in all there's no link button either. Merging
  with a Google account doesn't check the limit: the person picks which homes to keep.
- **Home order** changes by dragging the bubbles, like products: the home under the finger
  takes its place, the others spring aside, and a home carried out of the row leaves it
  closed up. The order is per member and shared by their devices: the
  `household_members.sort_order` column and `reorder_households` (0023). A new home goes last.
- **Trash.** While a home is held, the avatar turns into a red trash can that twitches now and
  then; "+" and the link button hide. A home dropped into it: a member gets "Leave “…”?", the
  owner of a shared home gets the heir picker (there's no other way here), an owner alone in
  the home gets "Delete “…”?". The open home is the avatar itself, so the last home can't be
  removed this way; "Clear home" in Settings stays for it.
- **Without a mouse or a finger** there's no dragging in the menu: with a keyboard or a screen
  reader a home is removed in Settings. Homes can't be reordered from the keyboard — the order
  is a convenience only.
- **Minimal view** hides the labels in the homes menu too.

Rollout order: migration 0023 first, then the app — the homes list is sorted by the new
column.

## Addendum (v1.10.1, December 2026): when no homes are left

An owner still doesn't delete their last own home but clears it; to leave entirely there's
"Delete account". But a person with no own homes can end up with none: they left their only
home of someone else's, were removed from it, or it was deleted for everyone. The app used to
quietly create an empty "Our home" for them.

- Now there's a "No homes yet" screen instead: one card, without the house on top. First a new
  home (name "Our home", avatar, "Create home"), then, after "or", "Have an invitation?" and a
  link field. Joining is the same `useJoinByLink` as in the menu and Settings, with the same
  errors and limit.
- A device marker, `home-stock:last-home-left`, tells this case from the first launch. Leaving
  the only home sets it (before the request, since Realtime may empty the homes list before the
  response), and so does the last home disappearing from the list (together with the "“…” is
  no longer in your list" toast). It's cleared as soon as there's a home again, and on signing
  out or deleting the account.
- The "Leave home" confirmation for the only home adds: "This is your only home — next you can
  create your own or join another one with a link."
- The first launch and an owner's "Clear home" are unchanged: a new home is created by itself.
