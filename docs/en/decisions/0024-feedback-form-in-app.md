# 0024. Feedback through a form in the app

**Status:** accepted · November 2026

## Context

Before the launch we need a way to hear about bugs and about what people miss. Otherwise
the only signal is that someone stopped opening the app. Sending feedback has to be easy
from a phone, including from the app on an iPhone Home Screen, and it should arrive with
enough details to reproduce a bug.

Options:

1. A `mailto:` link with the address and a "Copy" button next to it. From the Home Screen
   on an iPhone `mailto:` opens only the built-in Mail; people who use Gmail instead see
   "Restore Mail" or nothing. The author's address ends up in the open code.
2. A Telegram link. Not everyone has it (Japan uses LINE, Vietnam uses Zalo), and device
   details can't be put into the chat.
3. A form of our own in the app; the feedback is written to the database.
4. GitHub Issues. Needs a GitHub account, everything is public.
5. An external form (Google Forms, Tally). Someone else's service with its own cookies;
   the details go to a third party.

## Decision

Option 3.

- A "Feedback" group in the settings: "Report a problem" ("Something not working or
  found a bug — tell us here. Ideas are welcome too") and "Version 1.x.y".
- `FeedbackSheet` (`features/send-feedback`): the kind is "Bug" (default) or "Idea", a
  message up to 1000 characters, an optional "How to reach you" up to 100. The sheet
  closes only once the feedback got through: on an error the text stays.
- **A snapshot, not a profile.** The feedback carries details as of sending: version,
  language, theme, accent, "Not by colour alone", dot place, minimal view, icon,
  tips, tour step, device and browser, system, app or browser tab, screen and font size,
  online or not, anonymous or Google account, how many sections, items, shopping rows and
  members. No titles, names or email. The list is visible in the sheet under "What else
  is sent", so people know what they send. A standing profile with every user's settings
  was rejected: it would collect details about everyone, including those who never write,
  and it would go stale — a bug needs the state at the moment of the bug.
- The database (migration 0014): table `private.feedback` and function
  `public.send_feedback`. Nobody can read the feedback through the Data API. The function
  checks sign-in, kind, the length of the message, the contact and the snapshot (an object
  up to 4000 bytes), and lets one user send at most five a day; the sixth is error
  `FB429`, and the app answers with a "try again tomorrow" toast.
- `user_id` is kept for the limit. When the user is deleted (merge into a Google account,
  a forgotten anonymous user) the feedback stays without an author (`on delete set null`):
  otherwise a merge would wipe what was written before signing in.
- The version comes from `package.json` through `define` in `vite.config.ts`
  (`APP_VERSION`). A test checks it against the first version in `CHANGELOG.md`, so the
  number goes up with every release.
- Demo mode has no server: the sheet warns that the feedback goes nowhere.

## Consequences

- The author reads feedback in the Supabase dashboard: Table Editor → schema `private` →
  `feedback`. There are no notifications; they can be added later (Database Webhook →
  Edge Function → Telegram bot) with no changes to the app or the CSP.
- A reply is possible only if the person left a contact.
- The CSP doesn't change: the request goes to Supabase, which `connect-src` already allows.
- Deploy order: migration 0014 first, then the merge into `main`. Without the migration
  the form shows up but sending ends with an error toast, and the text stays in the sheet.
