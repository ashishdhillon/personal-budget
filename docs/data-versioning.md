---
type: Design
title: Versioned data roots
description: How stored data changes shape after launch — each user's data sits in a folder named for its version, the server upgrades all of it at once through tested steps and keeps the old folder as a backup, and database rules stop tabs on older code from writing.
resource: firebase/database.rules.json
tags: [firebase, schema, migrations, versioning, persistence]
---

# Versioned data roots

> Status: **design** (not built yet; #744). Until "Firebase Schema Migrations" in [`AGENTS.md`](../AGENTS.md) points here, the rules there apply.

When a stored shape changes after launch, the server upgrades all of a user's data together, the first time that user's data is needed after the release. The upgraded copy goes into a new folder and the old one stays as a backup. The database the app reads therefore holds one shape at a time, and the rest of the code needs no rules for old shapes.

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
- The code has one constant, `DATA_VERSION`: the version it reads and writes. All paths are built by one helper per SDK from that constant, so no other code names a folder.
- Data stored before this design sits directly under `users/{uid}` with no `meta`. That is **version 0**, so a missing `meta/dataVersion` means 0 everywhere: in the server, the tab and the API check. A `data` folder without `meta` is an error, never version 0.

A version on each record, upgraded in memory on every read, was designed first and rejected. Old and new shapes would have stayed mixed for good, and every partial update, every direct reader of stored fields and every old tab would have needed its own rule.

## Upgrading

### Steps

Each version has one step, in `src/server/data-versions/`, that turns the whole tree at version N into version N+1. Steps run in order, in memory, so data that is several versions behind is upgraded in one go and only the result is stored.

A step is frozen once it ships:

- **Plain data in and out.** It never imports the app's schemas or converters, which keep changing.
- **Pure.** No clock, no network, no generated ids: the same input always gives the same output.
- **It can change anything in the tree,** such as moving a collection, splitting a record or filling a field from another record. It copies what it doesn't change, including fields it doesn't know.
- **What was already unreadable passes through with its content untouched.** If the step moves a collection, the unreadable record moves with it, and the step says which path became which. Anything else that goes wrong throws.

Each version also has a **saved reader**: a copy of all the app's schemas at that version. While the version is current, a spec keeps the copy in step with the app, so a converter that is loosened to read a bad record updates both. It is frozen when the next version ships. It says which parts of a user's data were unreadable before an upgrade, in every collection, whether or not a step changes it. "Unreadable" means whatever the app reports, which can be part of a record: a month's `closed` snapshot can be unreadable while its inputs are fine.

A step with a mistake in it may be corrected, with its frozen output, so that anyone not yet upgraded gets the right data. Data it has already changed is [repaired separately](#rolling-forward-only).

Two open branches may both add the next version. The first to merge keeps the number, and the other renumbers its step. Reset any account used with an unmerged version before using it with other code, which would take its data for another version of the same number.

### Running one

The server function `ensureDataVersion(uid)` reads `meta/dataVersion` and compares it with `DATA_VERSION`:

- **The same:** nothing to do. This is every request but the first after a release.
- **Nothing stored at all** (a new user): it stores the version.
- **Behind:** it upgrades the data.
- **Ahead:** this server is older than the data. It refuses the request.

An upgrade runs in four parts. The first three are ordinary code in the request:

1. **Read** all of `users/{uid}`.
2. **Run the steps** on the current folder.
3. **Check the result.** It must be storable (no `undefined`, `NaN` or forbidden key, and within the database's depth and path limits). What the app's current converters report as unreadable must be exactly what the saved reader reported before, with paths moved as the steps say. One more means the upgrade broke something; one fewer means old data would now be read with a new meaning.
4. **Store it** in one firebase-admin transaction on `users/{uid}`. The callback only compares: if the data is still what part 1 read, it returns the same tree with `data/v{N}` and `meta/dataVersion` added and [old copies past the limit](#how-many-old-copies-to-keep) removed. If not, nothing is stored and the upgrade starts again from part 1. After a few tries it gives up like a failed upgrade, and the user can try again.

So an edit saved by a tab meanwhile is picked up and not left behind, and of two servers upgrading at once, the second finds the work done. A plain multi-path update would lose that edit.

The callback does so little because of how the SDK runs it. It is usually called first with `null`, before the data has arrived, and then again outside the request, where a thrown error is never returned to the caller and the request hangs. So the callback never runs a step or a converter, and hands a `null` back when part 1 found data. The transaction needs `applyLocally: false`, as in `runUserDataTransaction`; without it, other requests on the same server could see an empty, already upgraded account and write to it.

**If a step or the check fails, nothing is stored.** The user sees a message that their data is safe but couldn't be updated, with buttons to export it and to restore a file. The error goes to Sentry, never with stored values in it. So do the keys of any records that were passed through. The fix is a corrected step in a new release.

One user's data is small (the sample account exports as about 10 KB), so storing it whole is cheap. If an account ever nears the 4 MB export limit, this needs another look.

## Keeping old code out

After an upgrade, tabs still running older code are routine. They must not write old shapes into new data, or show new data wrongly.

### Direct writes: the database rules

The browser writes straight to the database from about a dozen services, so only the rules can stop a tab that is already open. They allow a write only to the folder in use:

```jsonc
"users": {
  "$uid": {
    ".read": "auth != null && auth.uid === $uid",
    "data": {
      "$v": {
        ".write": "auth != null && auth.uid === $uid && $v === 'v' + root.child('users').child($uid).child('meta/dataVersion').val()",
        "reconciliations": { /* the month key check, as today */ }
      }
    }
  }
}
```

The write rule on `$uid` goes away, because a rule that grants access applies to everything below it. So the browser can't write `meta`, an old folder or the version 0 paths. Older tabs, including those from before this design and edits they queued while offline, get a permission error, and go on seeing the old copy for as long as it is kept.

### API calls: the tab's version

The server writes with the Admin SDK, which skips the rules, and its replies are in the new shape. So `fetchApi` sends the tab's `DATA_VERSION` in a header, and `withIdentity` compares it with the server's before anything else runs. If they differ, it answers `412` with the code `data-version`, and `fetchApi` shows the reload screen. Tabs from before this design send no header, which counts as version 0.

- The status can't be `409`: tabs already open take that to mean the month is closed, and drop what was typed for it.
- Signing in and out and the test-user route don't go through `withIdentity`, so any tab can still use them.
- MCP clients send no version. They hold no copy of the app's shapes, and always get the server's.

A request can pass this check on the old server just before the new one upgrades the data, and then save to the old folder. So after a handler or MCP tool that writes, the server reads `meta/dataVersion` again. If it isn't the server's own version, the reply is an error saying the change may not have been saved, and to check before repeating it: the upgrade may have included it.

### Tabs with the version check

The app shell subscribes to `meta/dataVersion` and renders pages only when it matches:

| `meta/dataVersion`        | The tab                                                                                                            |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Not loaded yet            | Shows loading.                                                                                                     |
| Can't be read             | Uses the version in the server's reply to the same upgrade request, so pages can still load through the API.       |
| Matches (missing means 0) | Subscribes to the current folder and works as normal.                                                              |
| Behind                    | Asks the server to upgrade, and waits. Subscriptions stay off (`useRealtimeSubscription` takes an undefined path). |
| Ahead                     | Stops and asks for a reload. A tab that was open during the upgrade gets here at once, because the value is live.  |

A tab that loses its connection after that keeps the version it has and stays open.

Edits typed but not yet saved are lost when a tab has to reload. An edit the database had already accepted is part of the upgrade.

## Rolling forward only

Code older than the data refuses to run, so **a Vercel rollback past an upgrade is not allowed**: it would lock everyone out until it was undone. Reverting the upgrade's PR on `main` is the same thing. Fix a bad release with a new one.

If an upgrade itself stored wrong data, correct the step, and repair the accounts it has already changed with a [script](#when-a-migration-script-is-still-the-tool) that takes the original values from the old copy. A later step can't do this: it sees only the current data, and after a restore the old copy may belong to different data.

A rollback between two releases with the same `DATA_VERSION` is safe, as today. A release from before the version check is the exception: it doesn't refuse, and would read and write the version 0 data as if it were current. So the check must be live and settled before the first upgrade ships.

Previews and local servers share the staging database, so code on a branch with a newer version upgrades whichever account it signs in as, and other code then refuses that account. Test such a branch locally as your own `<name>.localhost` user. A preview can't use those, so give it an account nothing else needs and seed it again afterwards.

## Export and restore

- An export (#886) records the data version it was made at, and holds the current folder only. The file's own `version` goes to 2 for this, so releases that don't know about data versions refuse it. A file at `version` 1 holds version 0 data.
- A restore (#893) refuses an export from a newer data version. An older one is upgraded in memory by the same steps and checked the same way, then stored in the current folder with `meta/dataVersion`, in one transaction on `users/{uid}`. If a step or the check fails, the restore is refused and nothing is stored.
- **Neither needs the stored data to be upgraded first,** so both still work when an upgrade fails. Export then returns the folder `meta/dataVersion` names.
- The data now sits two levels deeper, so the nesting and path-length limits that a restore checks shrink to match.

## Testing

- **Each step** has a frozen input and output: a whole user's data at that version, made from the sample data when the version ships. Specs also cover an unreadable record and a field the step doesn't know, which must both come out unchanged.
- **The chain** runs from every version's frozen input to the latest, and the result must pass the same check as a real upgrade, with nothing unreadable.
- **The upgrade function** is tested for an edit made while it runs, two servers at once, a step that throws, a result that can't be stored, an unreadable record in a collection no step changes, a new user, and data newer than the code. These use the real SDK's transaction, not a mock.
- **The rules** are tested in the Firebase emulator, which the repo doesn't have yet: writes to the current folder, an old one, a future one, `meta`, the version 0 paths and another user, with and without `meta`. The tests must show that `'v' + 3` is `v3` in a rule, since a wrong answer would block every save.
- **Before a release whose step changes or moves existing data,** the owner exports their data, and the step is run on that file locally with a script that only reads the file and prints counts, differences and unreadable records. The unreadable ones must be those the app already reported. A step that only copies the data, for a new optional field, doesn't need this. The export stays on the owner's machine and out of the repo, the PR and any agent's output.

## When a migration script is still the tool

Anything inside one user's data is a step, including moving it between paths, splitting or merging records, and filling in values from other records. A one-off script in `scripts/migrations/` is for what a step can't reach: data outside `users/{uid}`, data that spans users, or a repair to accounts that a faulty step has already changed.

No script is needed for users who haven't opened the app since a change. Their data stays at its old version until they do, so steps are never deleted.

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

**Recommended: every change to a stored shape, including a new optional field.** Older tabs rewrite some records whole, and drop the fields they don't know. With a new version they can't write at all. For an added field the step just copies the data. A spec compares the stored schemas with a saved description of them and fails if they change without a new version, so nobody has to remember the rule.

This is stricter than [`AGENTS.md`](../AGENTS.md), which says that additive changes never need a migration. The cost is that any release that changes a stored shape can't be rolled back, and open tabs need a reload. The alternative is to raise the version only for breaking changes. That keeps rollback for small additions, but needs a judgement each time about whether older code could lose the field.

### How many old copies to keep

**Recommended: the five newest.** If every stored-shape change makes a copy, a small limit could remove the copy from before a big change within days. At this size, five cost almost nothing. The copy an upgrade starts from is never removed by that upgrade, and version 0's data counts as a copy. Exports leave old copies out: they are there to repair an upgrade, and the owner's own exports are the long-term backup.

This removes old copies by count. [`AGENTS.md`](../AGENTS.md) says a migration must not delete old data until it is verified, so the owner would be accepting five later upgrades as that verification.

### What runs an upgrade

**Recommended: whatever needs the data first.** The app shell asks for it when it loads, and every API call and MCP tool runs `ensureDataVersion` before its handler. An API call or MCP tool that arrives first therefore waits a moment and then answers normally. They fail only in these cases:

| Case                                 | API   | MCP                                                      |
| ------------------------------------ | ----- | -------------------------------------------------------- |
| The tab's version isn't the server's | `412` | Doesn't apply                                            |
| A step or the check failed           | `503` | An error saying the data is safe but couldn't be updated |
| The data is newer than the server    | `503` | An error saying this version of the app is out of date   |

Export and restore are exempt from the second case.

### Restoring an older export

**Recommended: upgrade it before storing it,** as described above. Storing it in its old folder and setting the version back would also work, but for a moment it would let tabs on that older code write again, and it would overwrite a backup.

## Rollout

The first upgrade, from version 0 to 1, only moves the data: each collection goes from `users/{uid}` to `data/v1` unchanged. It is a breaking change to live data, so it gets its own PR and runs through the mechanism above instead of a separate script.

**Before it:** #887, #921, #925, #930 and the fix for #899 (so an unreadable record is reported and never overwritten), then #886, #893 and #901 (so there is a backup to restore). Each of the steps below is its own PR:

1. **One place for paths.** All reads and writes build their paths through one helper per SDK, still at version 0. A lint rule blocks a hand-written `users/…` path. Nothing changes for the user.
2. **The mechanism.** The steps, `ensureDataVersion`, the API check, the app shell's check, and the reload and failure screens, with `DATA_VERSION` still 0. It also adds the saved reader for version 0, the spec that compares stored schemas, and the script that tries a step on an export. It is tested with made-up steps, and nothing stored changes. It must be live in production before step 5 is merged.
3. **Rules tests.** The Firebase emulator in CI, testing today's rules first.
4. **`AGENTS.md`,** before the first breaking change. "Firebase Schema Migrations" points here, with the rules on additive changes and on deleting old data changed as [confirmed](#decisions-to-confirm), and the owner-only manual path from #901 removed.
5. **The move to `data/v1`.** The step leaves out `meta` and `data` themselves. The sample data, test-user setup and staging seed script store `data/v1` and `meta/dataVersion` together. Export and restore record and check the version. [Firebase Realtime Database Schema](database-schema.md) gets the new paths, as it does with every later version.
6. **The rules,** once step 5 is live in production, with the schema page's security section. #893's check that restore mirrors the rules (`rules-mirror.spec.ts`) changes with them. Merging this deploys them to staging, where any branch without step 5 can then no longer save from the browser, so open branches are brought up to date first.

The rules come after the move because they take access away: deployed first, they would block every save by the code then in production ([Deploying the Database Rules](database-rules-deployment.md#deploying-to-production)). In between, a tab from before the move could still save to the version 0 paths, where nothing reads it any more. So for step 5 the owner exports their data, closes every tab on every device, opens the new release once, checks the figures, and then approves the production rules. No later version needs a rules change of this kind.
