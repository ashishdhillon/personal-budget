---
type: Design
title: Versioned data roots
description: How stored data changes shape after launch — each user's data sits in a folder named for its version, the server upgrades all of it at once through tested steps and keeps the old folder as a backup, and database rules stop tabs on older code from writing.
resource: firebase/database.rules.json
tags: [firebase, schema, migrations, versioning, persistence]
---

# Versioned data roots

> Status: **design** (not built yet; #744). Until "Firebase Schema Migrations" in [`AGENTS.md`](../AGENTS.md) points here, the rules there apply.

When a stored shape changes after launch, the server upgrades all of a user's data together, the first time that data is needed after the release. The upgraded copy goes into a new folder and the old one stays as a backup. The app therefore only ever reads one shape.

[Firebase Realtime Database Schema](database-schema.md) describes the shapes themselves.

## Where data lives

```
users/{uid}/
  meta/dataVersion: 3        the version in use
  data/
    v1/                      older copies, kept as backups
    v2/
    v3/                      the current data: budgetLedgers, creditCards, …
```

- The version covers **all of one user's data**. Records carry no version of their own.
- One constant, `DATA_VERSION`, is the version the code reads and writes. One helper per SDK builds every path from it.
- Data stored before this design sits directly under `users/{uid}`. That is **version 0**, and a missing `meta/dataVersion` means 0 everywhere. A `data` folder without `meta` is an error, for export too.

A version on each record, upgraded in memory on every read, was designed first and rejected. Old and new shapes would have stayed mixed for good, and every partial update, every direct reader of stored fields and every old tab would have needed its own rule.

## Upgrade steps

Each version has one step, in `src/server/data-versions/`, that turns the whole tree at version N into version N+1. Data several versions behind goes through the steps in order, in memory, and only the result is stored. After each step the tree is put into the form the database would return (no empty objects, for one), so a chain gives the same result as separate upgrades.

- **Steps are pure and stand alone.** No clock, network or generated ids, and no imports of the app's schemas, which keep changing.
- **A step can change anything in the tree.** It copies what it doesn't change, including fields it doesn't know.
- **A field whose type or meaning changes gets a new name,** so an old value can never be read with the new meaning.
- **Records that can't be read pass through unchanged,** moving with their collection. A step may repair one it recognises. If a readable record needs a value from one that can't be read, the step says what happens, and the record stays readable.
- **Steps are never deleted, and are frozen once shipped.** The exception is a mistake: correct the step and its expected output, so that anyone not yet upgraded gets the right data. [Data it has already changed](#rolling-forward-only) is repaired separately.

Each version also has a **saved reader**, a copy of all the app's schemas, so an upgrade can tell which records couldn't be read beforehand. A spec keeps the current version's copy in step with the app, and it is frozen when the next version ships.

When two open branches add the same version, the first to merge keeps the number and the other renumbers. An account used with an unmerged version is reset before other code uses it.

## Running an upgrade

`ensureDataVersion(uid)` compares `meta/dataVersion` with `DATA_VERSION`. If they match, which is every request but the first after a release, there is nothing to do. If the data is newer, the server refuses the request. If it is older, the server upgrades it, in ordinary request code up to the last part:

1. **Read** all of `users/{uid}`.
2. **Run the steps** on the current folder.
3. **Check the result.** The database must be able to store it, and **nothing may become unreadable that wasn't before**: the app's current converters are compared with the old version's saved reader, by full path, counting parts of a record such as a month's `closed` snapshot. Anything that becomes readable is reported, not refused.
4. **Store it** in one firebase-admin transaction on `users/{uid}`, only if the data is still what part 1 read. It adds the new folder and version, and removes [copies past the limit](#how-many-old-copies-to-keep). If the data has changed, start again, up to a few times.

Part 4 is why an edit saved during the upgrade isn't left behind, and why two servers can't both upgrade. A plain multi-path update would lose that edit. A new user's version is stored the same way, only while the account is still empty.

Two limits on that transaction come from how the SDK works. Its callback only compares and returns the prepared tree, because an error thrown there never reaches the caller and the request hangs. It also needs `applyLocally: false`, as in `runUserDataTransaction`, or other requests on the same server can see an empty, already upgraded account.

**If a step or the check fails, nothing is stored.** The user is told that their data is safe but couldn't be updated, and can still export it or restore a file. The error goes to Sentry without any stored values. The fix is a new release.

## Keeping old code out

Tabs still running older code are routine after a release. They must not change newer data, or show it wrongly.

**Direct writes: the database rules.** The browser writes straight to the database from about a dozen services, so only the rules can stop a tab that is already open:

```jsonc
"$uid": {
  ".read": "auth != null && auth.uid === $uid",
  "data": {
    "$v": {
      ".write": "auth != null && auth.uid === $uid && $v === 'v' + root.child('users').child($uid).child('meta/dataVersion').val()"
      // the reconciliations month check moves here too
    }
  }
}
```

The write rule on `$uid` goes away, because it would allow everything below it. Older tabs, including those from before this design and edits queued offline, get a permission error, and go on seeing the old copy while it is kept.

**API calls: the tab's version.** The server's writes skip the rules, and its replies are in the new shape. So `fetchApi` sends the tab's `DATA_VERSION`, and `withIdentity` answers `412` if it isn't the server's, which shows the reload screen. A tab from before this design sends none, which counts as 0. (`409` is taken: open tabs read it as "this month is closed" and drop what was typed.) MCP clients hold no copy of the app's shapes, so they aren't checked.

An older server can pass that check just before a newer one upgrades the data. So after a write, the server reads `meta/dataVersion` again, and if it isn't its own version, says that the change may not have been saved and to check before repeating it.

**Tabs with the version check.** The app shell subscribes to `meta/dataVersion` and renders pages when it matches:

| `meta/dataVersion` | The tab                                                                                   |
| ------------------ | ----------------------------------------------------------------------------------------- |
| Not loaded yet     | Shows loading.                                                                            |
| Can't be read      | Uses the version the server replies with, so pages still load through the API.            |
| Matches            | Works as normal, and stays open if the connection drops.                                  |
| Behind             | Asks the server to upgrade, and waits with its subscriptions off.                         |
| Ahead              | Asks for a reload. The value is live, so a tab open during the upgrade gets here at once. |

Edits typed but not yet saved are lost in a reload.

## Rolling forward only

Code older than the data refuses to run, so **a Vercel rollback past an upgrade is not allowed**, nor is reverting its PR on `main`: either would lock everyone out. Fix a bad release with a new one. Releases from before the version check don't refuse, and would use the version 0 data as if it were current, so the check must be live before the first upgrade ships.

If a step stored wrong values without failing, correct the step and repair the accounts it changed with a [script](#when-a-migration-script-is-still-the-tool). The script changes a value only where it is still exactly what the faulty step made from the old copy. That protects later edits, and data restored since, which the old copy may have nothing to do with. An export made in between holds the wrong values too, and needs the same repair if it is ever restored.

Previews and local servers share the staging database. A branch with a newer version upgrades whichever account it signs in as, and other code then refuses that account. Use your own `<name>.localhost` user, or on a preview, an account nothing else needs.

## Export and restore

- An export (#886) holds the current folder and records its data version. The file's own `version` becomes 2, so older releases refuse it. A `version` 1 file holds version 0 data.
- A restore (#893) refuses a file from a newer data version. An older one goes through the same steps and check, then replaces the current folder in one transaction on `users/{uid}`.
- Both work when an upgrade has failed, because neither needs the stored data to be upgraded first.
- The data sits two levels deeper, so restore's depth and path-length limits shrink to match.

## Testing

- **Each step** has a frozen input and expected output: a whole user's data at that version, with a record that can't be read and a field the step doesn't know. A step that uses one record to change another is also tested with that record unreadable.
- **The chain** runs from every version's frozen input to the latest and must pass the same check as a real upgrade. One case is a bad record that a later version learned to read.
- **Running an upgrade** is tested with the real SDK's transaction: an edit meanwhile, two servers, a failing step, a result that can't be stored, a new user, and newer data.
- **The rules** are tested in the Firebase emulator: the current, an old and a future folder, `meta`, the version 0 paths, another user, and no `meta`. This must prove that `'v' + 3` is `v3` in a rule, since a wrong answer would block every save.
- **On the owner's data:** before a release that changes or moves existing data, the owner runs the step on their own export with a local script that only reads the file and prints counts and differences. The export stays out of the repo, the PR and any agent's output.

## When a migration script is still the tool

Anything inside one user's data is a step, including moving it between paths, splitting or merging records, and filling in values from other records. A one-off script in `scripts/migrations/` is for data outside `users/{uid}`, data that spans users, and repairing accounts that a faulty step has changed. Users who haven't opened the app since a change need none: their data waits at its old version.

## Designing shapes that extend

An upgrade is cheap, but a shape that can grow still saves work:

- **Optional fields with defaults in the converter,** as `isFixed`, `priorSettings` and `purchases` have.
- **Lists or maps of child records, not numbered fields.** A goal's `purchases` can gain dated or financed purchases; `purchase1Amount` and `purchase2Amount` could not.
- **String unions over enums.**
- **No meaning packed into keys.** A key is an opaque id or one plain value, such as a month.
- **Whole snapshots for history.** Each `priorSettings` entry is a full copy of the goal's settings.

## Decisions to confirm

The owner chose the design above. These parts are still proposals.

### Which changes get a new version

**Recommended: every change to what is stored, including a new optional field.** An older tab that rewrites a whole record drops fields it doesn't know. Goals are rewritten whole; most other edits update single fields. A spec fails if the stored schemas change without a new version, so nobody has to judge each case. Only changing which values a converter accepts needs no version.

Each such release then costs more: it can't be rolled back, open tabs must reload, it uses up one kept copy, and open branches may have to renumber. A change that only adds a field uses a shared copy-only step, so it needs no code of its own. This is also stricter than [`AGENTS.md`](../AGENTS.md), which says additive changes never need a migration.

The alternative is a new version only for breaking changes, and for any new field on a record that is rewritten whole. That keeps rollback for most small additions, but relies on someone getting the judgement right.

### How many old copies to keep

**Recommended: the five newest,** and never fewer than the one an upgrade started from. Version 0's data counts as a copy. One user's data is small (the sample account exports as about 10 KB), so copies cost almost nothing; if an account with all its copies ever nears the SDK's write limit, this needs another look. Exports leave old copies out.

[`AGENTS.md`](../AGENTS.md) says a migration must not delete old data until it is verified. Removing copies by count takes five later upgrades as that verification.

### What runs an upgrade

**Recommended: whatever needs the data first.** The app shell asks for it on load, and every API call and MCP tool except export and restore runs `ensureDataVersion` before its handler. The first one waits a moment, then answers normally. If the upgrade fails, or the data is newer than the server, the API answers `503` and an MCP tool returns an error saying which.

### Restoring an older export

**Recommended: upgrade it first,** as above. Setting the version back instead would let tabs on that older code write again until the next upgrade, and would overwrite a backup.

### Ending the owner-only manual path

**Recommended: end it when this is live.** #901 lets the owner handle a breaking change by exporting, editing and restoring a file, until anyone else's data is stored. Edits made that way would bypass the version, and steps do the same job with tests. The owner granted it, so ending it early is theirs to decide.

## Rollout

The first upgrade only moves the data: each collection goes from `users/{uid}` to `data/v1` unchanged. It is a breaking change to live data, so it gets its own PR and is the first use of the mechanism.

**Before it:** #887, #921, #925, #930 and the fix for #899, so a record that can't be read is reported and never overwritten; then #886, #893 and #901, so there is a backup to restore. Then one PR each:

1. **One place for paths,** with a lint rule against hand-written `users/…` paths. Nothing changes for the user.
2. **The upgrade on the server:** steps, saved reader, `ensureDataVersion`, the specs and the local script. Nothing calls it yet.
3. **The version checks:** the API and MCP checks, the app shell's check, and the reload and failure screens, with `DATA_VERSION` still 0. It must be live before step 6.
4. **Rules tests** in the Firebase emulator, which the repo doesn't have yet, starting with today's rules.
5. **`AGENTS.md`:** "Firebase Schema Migrations" points here, changed as [confirmed](#decisions-to-confirm).
6. **The move to `data/v1`.** Sample data, test-user setup and the staging seed script store the new folder and version together. Export and restore record and check the version. The [schema page](database-schema.md) gets the new paths.
7. **The rules,** once step 6 is live in production, with the schema page's security section and #893's `rules-mirror.spec.ts`. Merging it deploys the rules to staging, where branches without step 6 can then no longer save, so update open branches first.

The rules come last because they take access away: deployed earlier, they would block every save by the code then in production ([Deploying the Database Rules](database-rules-deployment.md#deploying-to-production)). Until then, a tab from before the move could still save to the version 0 paths, where nothing reads it. So for step 6 the owner exports their data, closes every tab on every device, opens the new release once, checks the figures, and approves the production rules. No later version needs a rules change of this kind.
