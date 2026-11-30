# 0026. Hardening before the launch

**Status:** accepted · December 2026

## Context

Before the public launch the app went through a security review: access rights and RLS,
sign-in and the account merge, database functions, site and Supabase settings,
dependencies, behaviour on errors, what is stored about a person and how to delete it.
Access rights held up: someone from one home can't read or change another, a member can't
remove others or raise their own role, and a guest without a session can't call any
function. The weak spots were elsewhere:

- an account without sign-up takes one tap, and the amount of data had no limit — one
  script could fill the free-tier database;
- an error while rendering left a blank white screen with no way out;
- through Realtime the app received changes from every home in the app, not just its own;
- the Google account email was visible to every member of a home, including someone who
  joined through a forwarded link (decision 0005 allowed this);
- there was no way to delete one's account and data, and after signing out on a shared
  computer the browser storage still held the person's email, name and homes.

## Decision

**Database** (migrations 0015–0021):

- Limits: a home holds at most 30 sections, 300 products, 30 manual shopping items and 20
  live invite links; a person owns at most three homes. Going over raises `LM429` with a
  "what:how many" hint, and the app shows a plain toast. 300 matches the Data API
  "Max rows" setting: it returns no more rows per request.
- `delete_my_account()`: the person leaves every home, homes where they were alone are
  deleted with all data, and a shared home passes to the member who has been there
  longest. A trigger now tidies a home after any member leaves, so deleting a user in the
  dashboard no longer leaves homes without members.
- The account email is no longer stored in the member row: a person knows their own from
  their sign-in, others see the name, photo and device. The column stays empty for older
  versions.
- `created_by` is set by the database, not the client.
- An audit log `private.audit_log`: joins, leaves, removed members and homes, invite links,
  deleted accounts. Only IDs and times, kept 90 days, read in the dashboard.
- A nightly job deletes expired merge tickets and invite links.
- New functions and tables in `public` start closed until a migration opens them.

**App:**

- An error boundary over the whole app and around each tab: "Reload" and "Reset data on
  this device" (the home snapshot).
- Realtime listens to inserts and updates of the user's own homes only
  (`household_id=in.(…)`). Postgres Changes can't filter deletes — foreign ones are
  recognised by their key and dropped without a request.
- "Delete account and data" in the Account group; the confirmation names the homes that
  will disappear.
- Signing out and deleting the account erase everything about the person from the device
  (`personOnDevice.ts`); a test makes sure every new `localStorage` key is assigned to the
  person or to the device.
- A "Data and privacy" page (`/privacy`, four languages, no scripts) — the same address is
  given on the Google consent screen.
- CSP allows requests only to the app's own Supabase project, not any `*.supabase.co`.

**Tests** in `supabase/tests/security.test.ts` compare the database catalog with the app's
list of functions and rights and check the rights in practice: a stranger, a member
without owner rights, a removed member.

## Consequences

- Since [decision 0027](0027-remove-home-and-home-menu.md), the three-own-homes limit applies only
  to creating a home (now also from the homes menu): an heir gets the home even with three of
  their own. The `/privacy` page also covers deleting a single home.
- Rollout order: migrations 0015–0021 first, then merging the v1.7 app. The migrations
  work with v1.6: after 0019, v1.6 shows the device instead of the email for members.
- A new RPC or new rights only together with the list in `security.test.ts`, or the test
  fails. That's on purpose.
- Moving to another Supabase project means changing the address in `connect-src`
  (`vercel.json`); a test checks it against `.env.local`.
- A limit hit doesn't reach the audit log: the error rolls the transaction back together
  with the entry. Such errors show up in the Postgres logs in the dashboard.
