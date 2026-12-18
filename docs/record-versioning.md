---
type: Design
title: Versioned records and upgrades on read
description: How stored records change shape after launch — a version on each record, upgrade steps chained on read so code sees the latest shape, how records are rewritten, when a migration script is still needed, what happens to a record that can't be read, and how each upgrade is tested.
resource: src/lib/firebase/schema/
tags: [firebase, schema, migrations, versioning, persistence]
---

# Versioned records and upgrades on read

> Status: **design** (not built yet; #744). Until "Firebase Schema Migrations" in [`AGENTS.md`](../AGENTS.md) points here, the rules there apply.

Once production holds real data, a change to a stored shape can't drop or reshape what is there. Prefer shapes that never need it ([Designing shapes that extend](#designing-shapes-that-extend)). When a breaking change is unavoidable, add an **upgrade step** that turns the old shape into the new one each time the record is read. Application code then sees only the latest shape, and nothing is rewritten in bulk.

[Firebase Realtime Database Schema](database-schema.md) describes the shapes themselves.

## Which tool a change needs

| Change                                                                  | Tool                                                               |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------ |
| New information with a safe default                                     | An optional field, defaulted in the converter. No version.         |
| A field's type or meaning changes, or a value comes from an older field | An upgrade step. No fallback to the old field in the converter.    |
| Data moves, a key's meaning changes, or other records are needed        | A [migration script](#when-a-migration-script-is-still-the-tool).  |
| A value in `settings`                                                   | A new key; its reader falls back to the old one ([below](#scope)). |

## Where the version lives: on each record

A record carries its version in a `schemaVersion` field at its root: a positive integer. A record without one is version 1, which is every record stored before this design. Each collection counts its own versions.

A version per collection or per user was rejected. Writes here touch one record or a few fields, so one collection routinely holds mixed versions: a record nobody has edited since a change, one written by a tab still running older code, one restored from an export. Only a version on the record itself describes each of them correctly.

### Scope

- **A record and everything nested in it** share one version. A goal's `purchases` and `priorSettings` entries change version with the goal.
- **A part that is written and read on its own has its own version.** That is a month's `closed` snapshot: it is written once, separately from the inputs, and a snapshot that can't be read must not hide them. It is upgraded where it is read (`closedFields`).
- **`settings` is not versioned.** Its values are read and written one at a time, so no reader would see a version beside them.
- **Keys are not versioned.** A change to what a key or path means is a migration.

## Upgrade steps, chained on read

A versioned collection keeps its steps in an `upgrades` module beside its converter (such as `reconciliation-expenses.upgrades.ts`), each keyed by the version it produces: step 2 turns version 1 into 2, step 3 turns 2 into 3. The latest version is the highest key, or 1 with no steps. Steps are never removed or renumbered.

A shared helper, `upgradeRecord`, runs before the converter's Zod schema:

1. It reads `schemaVersion`; absent means 1.
2. If that isn't a positive integer, or is higher than the latest this code knows, it throws, and the record is [unreadable](#a-record-that-cant-be-read-or-upgraded). A newer shape is never guessed at.
3. It applies each step from the record's version to the latest, in order, and returns the raw record at the latest version.

A step is frozen once it ships:

- **Raw in, raw out.** It takes and returns plain JSON, and never imports the collection's schema or domain types, which keep changing after it is written.
- **Pure and local.** No clock, no network, no other records.
- **A changed field gets a new name,** one no stored record may still hold. A field left behind or written late by older code is then ignored rather than misread.
- **It replaces fields that are saved together as a group.** A transaction's `date` and `order` are written in one edit, so a step that replaced `date` alone would let a late edit from an old tab pair the new `order` with the old date.
- **It tolerates its own output.** Where an old field and its replacement are both there, the replacement wins.
- **It accepts every valid record of its input version,** and its errors never quote stored values, because they are sent to Sentry.

## The version check ships everywhere first

Code can only refuse a newer record if it already checks versions. Today's schemas ignore an unknown `schemaVersion`, so a tab or release from before the check could read a version 2 record and miss a renamed optional field: a goal whose `deletedAt` was renamed would reappear.

So the first release of the mechanism puts `upgradeRecord`, with no steps, in front of **every** record converter. No collection ships its first step until that release has been live long enough for older tabs to have been reloaded, and production is never rolled back past it.

After that, releasing a step works like this:

- Older tabs show new-version records as unreadable until they are reloaded. The notice should say so: "too new" is a separate error from "malformed".
- Fix problems by rolling forward. Rolling back past a step hides the records written since, though it doesn't harm them.
- For a risky change, use two releases: the first reads the new version but still writes the old one, and the second starts writing it.

## Reading stored records directly

Some code works on stored records without going through a converter's result. It would see old shapes, so it must call `upgradeRecord` before it looks at any field. Raw collections are typed `unknown`, so that only `upgradeRecord` gives access to the fields. Today these are:

- moving a goal (`src/lib/goal-move.ts`), which checks that a goal is readable and then uses its raw fields;
- editing or deleting a goal purchase's expense (`linkedPurchases` and `updateTransactionAndGoalPurchase` in `src/services/goal-purchase.ts`, `withoutPurchasesOf` in `src/lib/transaction-delete.ts`);
- deleting a card (`deleteCreditCard` in `src/server/data/credit-cards.ts`), which looks for the card's id on raw expenses.

The last two look for links even in a record that is otherwise unreadable. They upgrade it first and, if that fails, look for the link under every name the field has had.

## Writing records

**Upgrading never writes.** Reads happen in every tab, in the API and in MCP tools; writing upgrades back from all of them would race real edits, and would gain nothing, because the read already returns the latest shape. An old record can stay old indefinitely.

**A new record** is `set` from the collection's `xToFirebase()` output, with the latest `schemaVersion` added once the collection has a step.

**A single-field update** (`update()`) doesn't know the stored record's version, so it never writes `schemaVersion`, and it may write only fields that no step adds, replaces or reads.

**Every other edit rewrites the record** in a transaction, through one shared helper that:

1. upgrades the stored record, and aborts without writing if it can't, so the caller can tell the user;
2. starts from that raw upgraded record, not from the parsed one, so a field added by a newer release is kept;
3. removes the optional fields this code owns and the fields the steps replaced, then lays the new values over it, as `overStoredGoal` (`src/lib/goal-ledger-rewrite.ts`) does today, nested records included;
4. writes the latest `schemaVersion`.

Three limits follow from how the app writes:

- `xToFirebase()` output must not be passed to `update()` in a collection with a step: it would label a record as new and leave its old fields in place. `updateCreditCard` does this today.
- An edit that spans records, such as deleting a card and clearing it from its expenses, stays atomic by using one transaction on their common parent (`users/{uid}`, as `runUserDataTransaction` does). Such a transaction passes through, as stored, everything it doesn't change.
- Server code must not report an unreadable record inside a firebase-admin transaction callback, which can run in another request's context (`src/server/unreadable-records-scope.ts`). It notes the error there and reports it once the transaction returns.

## When a migration script is still the tool

Upgrades on read cover changes to one record's own shape. A one-off script in `scripts/migrations/` is still needed to:

- move data between paths or collections, or change what a key means;
- split one record into several, or merge several into one;
- fill in values from other records or from outside the database;
- delete data the app no longer reads.

A script is idempotent, runs on staging first, and doesn't delete old data until the new data is checked. It does its work inside a transaction, on the value the transaction gives it, so an edit made meanwhile isn't lost. "Firebase Schema Migrations" in [`AGENTS.md`](../AGENTS.md) says whether something else may stand in for a script. Nothing stands in for an upgrade step.

The database rules (`firebase/database.rules.json`) are no reason for a script, but old records stay at their old versions, so any rule that validates a record must accept every version.

## A record that can't be read or upgraded

A record that fails its upgrade or its schema is reported, counted in the app's notice and kept as stored, as "A record that can't be read" in [Firebase Realtime Database Schema](database-schema.md#design-notes) describes, with its exceptions. Nothing stored for good, such as a closing snapshot or a moved goal's funding, is worked out while a record it depends on can't be read.

One exception matters here: an unreadable open month reads as blank and can still be edited, which would overwrite parts of a newer record. `reconciliations` therefore can't have a step until #899 is fixed.

The fix is to correct the step or the converter; the record then reads again, with no write.

## Export and restore

An export (#886) holds each record exactly as stored, at its own version, and a restore (#893) writes it back the same way. Neither upgrades anything: a restored record is upgraded when it is read. The export file's own `version` describes the file, not the records in it.

- An export from before a migration script ran puts data back where the code no longer looks, with nothing to report it. Run the later scripts again after restoring one.
- An export from a newer release restored into an older one gives records that are unreadable until the newer release is back.
- A hand-edited record either keeps its shape and `schemaVersion`, or has both changed to match.

## Testing every upgrade

Each collection with a step keeps **frozen fixtures**: one raw record per version, added when that version ships and never edited. They are the deliberate exception to updating fixtures to the new shape. Its specs cover:

1. every fixture, from version 1 up, read through the converter;
2. each step on its own, and on a record that already has the new fields;
3. a record at the latest version with a stray old field;
4. a rewrite of an old record: it stores the latest version, drops the replaced fields, clears a cleared field, and keeps a field the code doesn't know;
5. that no version lacks a fixture.

`upgradeRecord` and the rewrite helper have their own specs, which run a made-up collection with two steps from stored record to rewrite, and cover versions that are too new or malformed.

## What a breaking change's PR contains

- The upgrade step, with its frozen fixture and specs.
- A check of every writer of the collection, and every [direct reader](#reading-stored-records-directly), moving those that touch a replaced field to the rewrite helper or `upgradeRecord`.
- The new shape in [Firebase Realtime Database Schema](database-schema.md).
- The sample data in `src/server/test-user/staging-profiles.ts`, updated by hand. It is stored raw, so it needs the new shape and the new `schemaVersion`.

## Designing shapes that extend

Most changes need no version at all. Favour shapes that grow without breaking:

- **Optional fields with defaults in the converter,** so older records read without them, as `isFixed`, `priorSettings` and `purchases` do. Don't reuse a name that old records may still hold, such as a goal's `fundedAmount`.
- **Lists or maps of child records, not numbered fields.** A goal's `purchases` can gain dated or financed purchases; `purchase1Amount` and `purchase2Amount` could not.
- **String unions over enums.** In a value that is only ever written when the user sets it, such as the posture, an unknown value can fall back to a default. In a record that gets rewritten it must make the record unreadable instead, or an old tab would save the default over the new value.
- **No meaning packed into keys.** A key is an opaque id or one plain value, such as a month.
- **Whole snapshots for history.** Each `priorSettings` entry is a full copy, so a setting added later is just a field that older entries lack.

## Rollout

1. `upgradeRecord`, the rewrite helper and their specs, with the version check in front of every record converter. Reconciliation expenses are the reference: their edits go through the rewrite helper. No collection has a step yet, so nothing stored changes.
2. A collection gets its first step when it first needs a breaking change, following [What a breaking change's PR contains](#what-a-breaking-changes-pr-contains).
