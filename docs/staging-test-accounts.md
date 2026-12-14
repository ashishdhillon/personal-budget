---
type: Guide
title: Staging Test Accounts
description: The seeded email/password test users in the staging Firebase project and how to (re-)seed them.
resource: scripts/seed-staging.mjs
tags: [staging, testing, firebase, seed, preview]
---

# Staging Test Accounts

`scripts/seed-staging.mjs` seeds a small set of email/password test users into the
**staging** Firebase project, each with a distinct, recognizable data profile so
preview/staging testing (and the account switcher, #321) exercises realistic
states. It never touches production — see [Safety](#safety).

## Accounts

| Email                   | Profile                                                                                                                                                                                                                                         |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `new-user@staging.test` | **New user** — no data; the first-run empty state.                                                                                                                                                                                              |
| `active@staging.test`   | **Active user** — three ledgers (two cash-capped, one with a deposit dated in the seed month), transactions, two savings goals, two annuities, reconciliation accounts + expenses (every type), two investment accounts and a Balanced posture. |
| `edge@staging.test`     | **Edge cases** — a fully-funded goal (`fundedAmount == targetAmount`) and a cash-capped ledger.                                                                                                                                                 |

The data shapes match the [Firebase Realtime Database Schema](database-schema.md).
Login is normally by **custom token** (the MCP test harness mints one via the Admin
SDK — see [Testing the MCP server](mcp-server-testing.md)), so these accounts need
**no shared password**. `STAGING_TEST_PASSWORD` is optional — set it only if you want
to sign in as a test user by password (e.g. manual UI UAT); otherwise the seed assigns
each account a random throwaway that nobody reads.

Signing in as one of these on any PR preview signs you in on all of them; see
[Shared Sign-in](shared-sign-in.md).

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
