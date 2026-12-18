---
type: Design
title: Versioned records and upgrades on read
description: How stored records change shape now that production holds real data — a version on each record, upgrade steps chained on read so code always sees the latest shape, no write-back on read, when a migration script is still needed, what happens to a record that can't be read, and how each upgrade is tested.
resource: src/lib/firebase/schema/
tags: [firebase, schema, migrations, versioning, persistence]
---

# Versioned records and upgrades on read

Production holds real data, so a change to a stored shape can no longer drop or reshape what is there. This page is the long-term strategy (#744). Prefer shapes that never need it ([Designing shapes that extend](#designing-shapes-that-extend)); when a breaking change is unavoidable, add an **upgrade step** that turns the old shape into the new one as the record is read. Application code then only ever sees the latest shape, and nothing is rewritten in bulk.

[Firebase Realtime Database Schema](database-schema.md) describes the shapes themselves.

## Where the version lives: on each record

Every record carries its own version in a `schemaVersion` field at its root: a positive integer. A record without one is version 1, which is every record stored before this design. Versions count per collection, so expenses at version 2 says nothing about accounts.

A version per collection or per user was rejected. RTDB writes one record (or a few paths) at a time, so moving a whole collection to a new version would have to rewrite every record in one transaction, and anything that missed it would be misread. Mixed versions are normal, not an error state:

- a tab still running last week's code writes the shape it knows;
- an export holds records at whatever versions they had, and a restore writes them back as they are;
- a record nobody has edited since a change stays at its old version.

A version on each record describes exactly the record it sits on, so each of these reads correctly.

What one version covers: the record and everything nested under it. A goal's `purchases`, its `priorSettings` entries and a month's `closed` snapshot are part of their parent record and change version with it. Keys are not versioned: a change to what a key means (a path segment, a month key) is a [migration](#when-a-migration-script-is-still-the-tool).

## Upgrade steps, chained on read

Each versioned collection keeps its steps in an `upgrades` module beside its converters in `src/lib/firebase/schema/` (for example `reconciliation-expenses.upgrades.ts`), as an ordered list: the first step turns version 1 into 2, the next 2 into 3, and so on. The collection's latest version is the number of steps plus one.

A shared helper (`upgradeRecord`) runs before the converter's Zod schema:

1. Read `schemaVersion`; absent means 1.
2. If it is not a positive integer, or is higher than the latest this code knows, the record is [unreadable](#a-record-that-cant-be-read-or-upgraded). A higher version happens after a rollback or in a tab running older code; it is never guessed at.
3. Apply each step from the record's version to the latest, in order, then set `schemaVersion` to the latest.
4. The converter's current schema parses the result. The schema requires `schemaVersion` to be the latest, so a converter can never be handed an older shape by mistake.

`firebaseToX(id, data)` becomes `parse(upgradeRecord(data, X_UPGRADES))`; callers do not change.

A step is frozen once its version has shipped, and follows these rules:

- **Raw in, raw out.** It takes and returns plain JSON objects, and never imports the collection's current schema or domain types, which keep changing after the step is written. It describes the stored shape at that version, so it stays correct.
- **Pure and local.** No clock, no other records, no network. A change that needs another record's data is a migration.
- **A changed field gets a new name.** A step never reuses a field's name for a different type or meaning. Most writers update single fields, so a tab still running older code can write an old field onto a record already at the new version. Under a new name, that stray field is ignored: the old tab's edit is lost, but the record is never misread.
- **Idempotent on the newer shape.** A step must leave a record that already has its target shape as it is. Where an old field and its replacement are both there, the replacement wins.
- **Total for its version.** It must not throw on a valid record of its input version. It may throw on input no version ever had; that record is then unreadable, not dropped.

## Writes always use the latest version; reads never write

A write of a whole record goes through the collection's `xToFirebase()`, which writes the latest shape and stamps the latest `schemaVersion`. So a record upgrades the next time the app saves all of it, and not before.

**Nothing is written back on read.** A read happens in many places at once (live subscriptions in every tab, the server's endpoints, MCP tools). Writing from all of them would race other writes and stale tabs, would make every read a write to production, and would gain nothing, because the read already returns the latest shape. An old record can stay old indefinitely; that is fine.

**Partial writes need care.** Most edits update only the fields that changed (`updateReconciliationExpense`, `PATCH /api/reconciliations/{month}`, clearing an expense's `cardId` when its card is deleted). Such a write doesn't know the stored record's version, so:

- it never writes `schemaVersion`, because stamping a record whose other fields are still in an old shape would make it misread;
- it may write a field that no step touches, which means the same at every version;
- it may not write a field that a step adds, changes or reads. That writer reads the record, upgrades it, applies the edit and writes the whole record in one transaction instead. Setting or clearing the new field alone on an old record would leave the old one behind, and the next read could bring its value back.

So the PR that adds a step checks every writer of the collection's path, and moves those that touch a changed field to a transaction.

There is no need to retire steps. Keeping them costs a few lines and keeps every old export restorable. To retire one anyway, first run the bulk-upgrade migration below, then delete the step and the fixtures it reads.

## When a migration script is still the tool

Upgrades on read cover changes to one record's own shape. A one-off script in `scripts/migrations/` is still the right tool for:

- moving data between paths or collections, or changing what a key means;
- splitting one record into several, or merging several into one;
- a backfill that needs other records or outside context (another collection's data, the user's timezone);
- a change the security rules must accept in both shapes while it runs (`firebase/database.rules.json` validates some paths);
- deleting data the app no longer reads;
- retiring an upgrade step: read each record below the step's output version, upgrade it with the same `upgradeRecord`, and write it back in a transaction that applies only if the version is unchanged.

A migration script is idempotent, runs on staging first, and does not delete old data until the new data is checked. Take an export first ([Export and restore](#export-and-restore)). While production holds only the owner's data, a hand-edited export and a restore may stand in for a script (#901). That stopgap ends before anyone else's data is stored.

## A record that can't be read or upgraded

A record that fails its upgrade or its schema is never silently dropped, deleted or overwritten:

- **Reported.** Every read goes through `parseCollection`, `readCollection` or `readOrReport` (`local/no-unreported-read` enforces it), which report the record to Sentry with its key and the error, never its contents.
- **Shown.** The app says how many records couldn't be read, so the user knows that some data may be missing. A list skips the record and shows the rest.
- **Kept.** The stored record is untouched. Writers must not destroy what they could not read: never `set` a collection root or any parent of records, and when a write rewrites several records of a collection (as goal priority changes do), leave a record it could not read as stored.
- **Not built on.** Anything stored for good, such as a month's closing snapshot or the funding a moved goal carries, is refused while a record it depends on can't be read.

"A record that can't be read" in [Firebase Realtime Database Schema](database-schema.md#design-notes) has the details and the known exceptions. A record newer than the running code is handled the same way.

The fix is forward: add or correct an upgrade step, or loosen the converter, and the record reads again on its next read, with no write. A one-off hand fix uses export and restore.

## Testing every upgrade

Each versioned collection keeps **frozen fixtures**: one raw stored record per version, in an `upgrades` spec beside the steps, written when that version ships and never edited afterwards. Its specs cover:

1. **Every old shape reads.** Each fixture, from version 1 up, goes through `firebaseToX` and gives the expected domain object.
2. **Each step on its own**, including that it leaves a record already in its target shape unchanged (idempotence).
3. **Mixed shapes read correctly**: a record at the latest version with a stray old field, and an old record that already has the new field.
4. **Writes are latest.** `xToFirebase` output carries the latest `schemaVersion` and reads back to the same domain object.
5. **Too-new and malformed versions are unreadable.** A version above the latest, zero, negative or non-integer throws, so `parseCollection` reports it.
6. **No version without a fixture.** A test walks versions 1 to latest and fails if any lacks a fixture, so a new step can't ship without its old shape pinned.

`upgradeRecord` itself has its own spec. Seed and test-user profiles (`src/server/test-user/staging-profiles.ts`) are written through the writers, so they are always at the latest version.

## Export and restore

The data export (#886) wraps the raw `users/<uid>` tree in an envelope (`format`, `version`, `exportedAt`, `appRelease`, `data`). The envelope's `version` describes the envelope only. The records inside `data` keep their own `schemaVersion`, or none, exactly as stored, because the export never parses or converts them.

So restore (#893) is a raw write and never upgrades anything: a restored record at an old version is upgraded on read like any other. An export taken before this design restores as version 1 records. An export from newer code restored into older code gives records that read as unreadable until the newer code is deployed again; they are kept, not lost. A hand-edited export either keeps a record's shape and `schemaVersion` as they were, or rewrites the record to the latest shape and sets `schemaVersion` to match.

## Designing shapes that extend

Most changes need no version at all. Favour shapes that grow without breaking:

- **Optional fields with defaults in the converter.** A new field is optional in the Zod schema and gets its default in `firebaseToX`, so older records read without it. Most past changes (`isFixed`, `priorSettings`, `purchases`) were done this way.
- **Lists or maps of child records, not fixed fields.** A goal's `purchases` map can gain dated or financed purchases later; `purchase1Amount` / `purchase2Amount` could not.
- **String unions over enums**, and readers that tolerate an unknown value with a safe fallback (as the reconciliation posture does), so a new value doesn't make old code throw.
- **No meaning packed into keys.** Keys are opaque ids, or a single plain value such as a month. A key can't be versioned or upgraded.
- **Whole snapshots for history.** Entries such as `priorSettings` hold a complete copy of the settings, so a setting added later is just an optional field the older entries lack.
- **Never change a field's meaning in place.** Add a new field instead, and stop writing the old one; drop it later with an upgrade step if it gets in the way.

A breaking change, one that would make existing data misread, needs an upgrade step and its fixtures in the same PR.

## Rollout

A collection adopts the mechanism the first time it needs a breaking change: it adds its upgrades module and fixtures, makes its schema require the latest `schemaVersion`, and has its whole-record writers stamp it. Until then, its records have no `schemaVersion` and read as version 1, which is what they are.

Reconciliation expenses adopt it first, as the reference implementation (#744). They need no breaking change today, so they start at version 1 with no steps, and the chaining is tested on `upgradeRecord` itself.
