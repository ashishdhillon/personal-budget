---
type: Guide
title: Staging Test Accounts
description: The isolated per-address test users for local testing, and the seeded email/password test users in the staging Firebase project.
resource: scripts/seed-staging.mjs
tags: [staging, testing, firebase, seed, preview]
---

# Staging Test Accounts

The **staging** Firebase project has two kinds of test user:

- [Local test users](#local-test-users): one per `<name>.localhost` address, each
  with its own data and no password. Use these to test the app locally.
- [Seeded accounts](#seeded-accounts): three shared accounts with fixed profiles,
  used by the MCP test harness.

## Local test users

Under `next dev`, every `http://<name>.localhost:<port>` address has its own
staging test user. Browsers keep cookies and Firebase's saved sign-in separate per
host, so several addresses stay signed in side by side without affecting each
other.

1. Start the dev server with the staging config in `.env.local`. Pull it with
   `envctl config pull --env staging`: the default target has no Admin SDK
   credentials, so the page would say the test user is not available.
2. Open the page you want to test at an address nobody else is using, such as
   `http://pr-700-review.localhost:3000/accounts`. The name is 1–63 lowercase
   letters, digits and hyphens, and can't start or end with a hyphen.
3. When you are signed out, any page except the sign-in, sign-up and password reset
   pages opens the address's test user page. Click one:
   - **Start with sample data** replaces the user's data with the `active` profile
     below.
   - **Start empty** clears the user's data.
   - **Keep existing data** only signs in.

   You land on the page you asked for.

To reset later, or after signing out, open `/test-user` at the same address and
choose again. A reset changes only that address's user.

Good to know:

- **Different PRs need different dev servers.** An address picks the user, not the
  code. To test two PRs at once, run one dev server per PR, in its own worktree on
  its own port (`pnpm dev -p 3021`).
- **The port isn't part of the user.** `a.localhost:3000` and `a.localhost:3021`
  are the same user, and share cookies. Choose a name that is yours, not only a
  port.
- **Test users stay in staging** until someone deletes them. Any `local-test:` user
  is safe to delete.
- **Plain `localhost` is unchanged** and keeps the normal sign-in page.
- **The sample data's current month is only partly entered,** so `/investments`
  asks you to enter this month's balances in place of a recommendation
  until the rest are entered on `/reconcile`. Each value saves as it is
  entered. Its current allocation comes from the latest month with a balance
  for every holding, which is last month until this month's are all entered.
  Adding a holding reaches the partial state, since no month has its balance
  yet. The targets-only state needs a user with no holding balances in any
  month.
- **Past months are fixed history.** The month before last is already closed:
  `/reconcile` shows it read-only, "Closed" with its date, with Electric (since
  renamed "Electric Bill") marked "est." and Rent at its old $1,750. Last month
  is fully entered but open; the first visit after it has ended everywhere
  (12:00 UTC on the 1st) closes it with the setup as it stands then. Renaming an
  account or changing an expense afterwards leaves both as they closed. Reset
  the user to reopen last month; the month before last is reseeded closed.
- **Expenses have a year of history.** On `/expenses`, Electric Bill's page shows
  varying amounts, two marked "est.", an info icon on the months recorded under
  its old name (Electric), and two months with no reconciliation ("—"). Each month
  opens `/reconcile/YYYY/MM`. Months older than the month before last have only
  their bills entered, so `/reconcile` shows them closed with no result. A new
  expense shows the empty history. To see the load error, on `/expenses` make
  `window.fetch` reject URLs containing `/history`, click an expense and wait
  about 10 seconds for the retries.
- **Balances settle once per day**: a day's deposits and expenses net out before
  the ledger's cash and investments change, so the order of transactions within
  a day never changes a balance.
- **Try each investment recommendation case by editing the month.** On
  `/reconcile`, edit only the holding balances and "Already invested this
  month"; each change saves as it is entered. With the sample data's $600 ledger
  buys, holdings totalling $2,750 put investments ahead (Balanced recommends
  nothing) and $1,500 puts them behind. `/investments` works its
  recommendation out from the stored balances and today's setup, so changing
  the posture there shows each posture's explanation at once.
- **Reach the dashboard's other states through the app.** An expense larger than
  a ledger's balance overspends it. Purchases above a multi-purchase goal's
  target put it over target, and may overspend its ledger too. To complete the
  current month, enter every balance still missing on `/reconcile`: a low
  checking balance leaves a cash gap, and a high one leaves unallocated cash.
- **Goal funding is replayed from the ledger,** so a deposit, an edit or a goal
  change shows on the goals at once. Closing, deleting or moving a goal uses up
  one of the sample data's open goals, so reset with **Start with sample data**
  between such tries. A multi-purchase goal closes from **Close goal** on its
  page (`/goals/<id>/purchase`); a single-purchase goal closes when its purchase
  is recorded. Moving a goal is in **Edit goal** on that page, which has the
  Ledger field.
- **To see the cash-cap warning locally,** move the sample data's Three-month
  buffer into Car Maintenance: its target is above that ledger's $2,000 cash cap.
  The test-user page offers only the sample data, not the seeded `edge` profile.
- **To test a record that can't be read,** use **Export my data** on `/profile`,
  break a value in a copy of the file (a string for an amount, say), and load the
  copy with **Restore from a file…**. Restoring the original repairs it. An agent
  can attach the file with Claude in Chrome's `file_upload`, on the hidden file
  input beside the button.
- **Each browser signs in separately:** Chrome and the app's built-in browser each
  need their own click on **Keep existing data**.
- **There is no dark theme,** so there is nothing to check in dark mode.

The user is a real staging account with the uid `local-test:<name>`, so database
rules apply as usual. The server signs it in with a custom token from
`POST /api/test-user`, which refuses unless the app runs under `next dev`, the host
is `<name>.localhost`, the server's and browser's Firebase config both name the
staging project, and the request comes from the same origin. The endpoint and page
are `route.dev.ts` and `page.dev.tsx` files, which `next.config.ts` routes only
under `next dev`, so a production build doesn't contain them.

`next dev` also listens on the local network, where a caller can fake the host and
origin. All that gains them is a `local-test:` user in staging. To close it off,
run `pnpm dev -H 127.0.0.1`.

## Seeded accounts

`scripts/seed-staging.mjs` seeds a small set of email/password test users, each
with a distinct, recognizable data profile. It never touches production — see
[Safety](#safety). The profiles live in
[`src/server/test-user/staging-profiles.ts`](../src/server/test-user/staging-profiles.ts),
which the local test users share (its reconciliations are in
`staging-reconciliations.ts` beside it).

| Email                   | Profile                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `new-user@staging.test` | **New user** — no data; the first-run empty state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `active@staging.test`   | **Active user** — three ledgers (two cash-capped, one of them, Car Maintenance, with a cap raised from $250 on Feb 1 so its January deposit keeps the split it had under the old cap; one with a deposit dated in the seed month and an expense larger than its cash and a deposit the same day that covers it), transactions, three savings goals (one multi-purchase and partly bought, its airfare linked to a ledger expense; one single-purchase goal closed by its purchase, under Completed Goals), two annuities, reconciliation accounts + expenses (every type, one charged to a card, one the same every month), two credit cards, two investment accounts, a partly entered current month on Reconcile (checking, the rewards card, electric), a fully entered last month, a closed month before it and eight older closed months with only their bills entered, and a Balanced posture. |
| `edge@staging.test`     | **Edge cases** — a goal fully funded by its ledger's deposit, whose target is above that ledger's cash cap (it shows the cash-cap warning).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

The data shapes match the [Firebase Realtime Database Schema](database-schema.md).
Login is normally by **custom token** (the MCP test harness mints one via the Admin
SDK — see [Testing the MCP server](mcp-server-testing.md)), so these accounts need
**no shared password**. `STAGING_TEST_PASSWORD` is optional — set it only if you want
to sign in by password on the deployed staging site (locally, use a
[local test user](#local-test-users)); otherwise the seed assigns
each account a random throwaway that nobody reads.

## Running the seed

The script uses the Firebase Admin SDK against the staging project, reading the same
Firebase vars as `src/lib/firebase/admin.ts`. The simplest source is `.env.local` from
`envctl config pull --env staging` (see the MCP testing guide):

```bash
node --env-file-if-exists=.env.local scripts/seed-staging.mjs
```

Or provide them explicitly (`STAGING_TEST_PASSWORD` optional):

```bash
export FIREBASE_PROJECT_ID="personal-budget-staging-…"   # must contain "staging"
export FIREBASE_CLIENT_EMAIL="…@…iam.gserviceaccount.com"
export FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n…"
export FIREBASE_DATABASE_URL="https://personal-budget-staging-…-default-rtdb.firebaseio.com"

node scripts/seed-staging.mjs
```

Each account is created if missing (its password is (re)set on every run), then
its `/users/{uid}` subtree is written with a single `set()`.

## Idempotency

Re-running is safe: profiles use deterministic child keys and each user's subtree
is written with one `set()`, so a re-run upserts the same nodes rather than
duplicating — and resets the account to its known profile (any manual edits made
while testing are overwritten). The one moving part is the active user's
current-month deposit, dated in whichever month the seed runs so the Investments
page has this month's activity to show.

## Safety

The script **refuses to run** unless `FIREBASE_PROJECT_ID` names a staging
project (its id must contain `"staging"`), so it can never seed production. The
separate staging Firebase project (#319) is the real safety boundary; the emails
use the non-routable `.test` TLD and the password comes only from
`STAGING_TEST_PASSWORD` — no production credentials are ever referenced.
