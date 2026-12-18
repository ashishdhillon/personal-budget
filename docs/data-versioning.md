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
    v2/                      the backup the last upgrade left
    v3/                      the current data: budgetLedgers, creditCards, …
```

- The version covers **all of one user's data**. Records carry no version of their own.
- The code has one constant, `DATA_VERSION`: the version it reads and writes. All paths are built by one helper per SDK from that constant, so no other code names a folder.
- Data stored before this design sits directly under `users/{uid}` with no `meta`. That is **version 0**.

A version on each record, upgraded in memory on every read, was designed first and rejected. Old and new shapes would have stayed mixed for good, and every partial update, every direct reader of stored fields and every old tab would have needed its own rule.

## Upgrading

### Steps

Each version has one step, in `src/server/data-versions/`, that turns the whole tree at version N into version N+1. Steps run in order, in memory, so data that is several versions behind is upgraded in one go and only the result is stored.

A step is frozen once it ships:

- **Plain data in and out.** It never imports the app's schemas or converters, which keep changing. It holds its own copy of the old shape for the records it changes.
- **Pure.** No clock, no network, no generated ids: the same input always gives the same output.
- **It can change anything in the tree,** such as moving a collection, splitting a record or filling a field from another record. It copies what it doesn't change, including fields it doesn't know.
- **A record that was already unreadable passes through untouched.** A record is unreadable if it fails the step's copy of the old shape. Anything else that goes wrong throws.

### Running one

The server function `ensureDataVersion(uid)` reads `meta/dataVersion` and compares it with `DATA_VERSION`:

- **The same:** nothing to do. This is every request but the first after a release.
- **Nothing stored at all** (a new user): it stores the version.
- **Behind:** it upgrades the data.
- **Ahead:** this server is older than the data. It refuses the request.

The upgrade is one firebase-admin **transaction on `users/{uid}`**, which:

1. runs the steps on the current folder;
2. reads the result with the app's current converters, and stops unless every record they can't read is one that a step passed through;
3. stores `data/v{N}` and `meta/dataVersion` together, and removes folders [past the limit](#how-many-old-folders-to-keep).

It has to be a transaction and not a read followed by a multi-path update. A tab can save an edit between the two, and that edit would be left behind in the old folder. A transaction starts again with the new data instead. The same goes for two servers upgrading at once: the second finds the work done. The whole tree is a few KB, and `runUserDataTransaction` already rewrites it in one transaction.

**If a step throws, nothing is stored.** The user is blocked with a message that says their data is safe but couldn't be updated, and the error goes to Sentry (never with stored values in it). It is reported after the transaction, because its callback can run in another request's context (`src/server/unreadable-records-scope.ts`). The fix is a corrected step in a new release; the old folder hasn't changed.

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

The write rule on `$uid` goes away, because a rule that grants access applies to everything below it. So the browser can't write `meta`, an old folder or the version 0 paths. Older tabs, including those from before this design and edits they queued while offline, get a permission error, and go on seeing the old folder as it was.

### API calls: the tab's version

The server writes with the Admin SDK, which skips the rules, and its replies are in the new shape. So `fetchApi` sends the tab's `DATA_VERSION` in a header, and the server refuses any browser call where it is missing or different, before the handler runs. Tabs from before this design send none, so they are refused too. MCP clients don't send one: they hold no copy of the app's shapes, and always get the server's.

### Tabs with the version check

The app shell subscribes to `meta/dataVersion` and renders pages only when it matches:

| `meta/dataVersion` | The tab                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Matches            | Subscribes to the current folder and works as normal.                                                              |
| Behind, or missing | Asks the server to upgrade, and waits. Subscriptions stay off (`useRealtimeSubscription` takes an undefined path). |
| Ahead              | Stops and asks for a reload. A tab that was open during the upgrade gets here at once, because the value is live.  |

Edits typed but not yet saved in that tab are lost. An edit the database had already accepted is part of the upgrade.

## Rolling forward only

Code older than the data refuses to run, so **a Vercel rollback past an upgrade is not allowed**: it would lock everyone out until it was undone. Fix a bad release with a new one. If an upgrade itself stored wrong data, the fix is another step, which can read the backup folder if it needs the original values.

A rollback between two releases with the same `DATA_VERSION` is safe, as today.

Previews and local servers share the staging database. Code on a branch with a newer version upgrades the test user it signs in as, and other branches then refuse that user. So use a test user of your own for such a branch (`<name>.localhost`), and reset it afterwards.

## Export and restore

- An export (#886) records the data version it was made at, and holds the current folder only. An export without one is version 0.
- A restore (#893) refuses an export from a newer version.
- An older export is upgraded in memory by the same steps, then replaces the current folder in one transaction. If a step throws, the restore is refused and nothing is stored.

## Testing

- **Each step** has a frozen input and output: a whole user's data at that version, made from the sample data when the version ships. Specs also cover an unreadable record and a field the step doesn't know, which must both come out unchanged.
- **The chain** runs from every version's frozen input to the latest, and the app's converters must read every record of the result.
- **The upgrade function** is tested for an edit made while it runs, two servers at once, a step that throws, a new user and data newer than the code.
- **The rules** are tested in the Firebase emulator: writes to the current folder, an old one, a future one, `meta`, the version 0 paths and another user.
- **Before each release with a step,** the owner exports their data, and the step is run on that file locally with a script that only reads the file and prints counts, differences and unreadable records. The export stays on the owner's machine and out of the repo, the PR and any agent's output.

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

The cost is that any release that changes a stored shape can't be rolled back, and open tabs need a reload. The alternative is to raise the version only for breaking changes. That keeps rollback for small additions, but needs a judgement each time about whether older code could lose the field.

### How many old folders to keep

**Recommended: the last two.** Each upgrade removes anything older, so a mistake noticed one release late can still be repaired. Version 0's data counts as a folder. Exports leave old folders out: they are there to repair an upgrade, and the owner's own exports are the long-term backup.

### What runs an upgrade

**Recommended: whatever needs the data first.** The app shell asks for it when it loads, and every API call and MCP tool runs `ensureDataVersion` before its handler. An API call or MCP tool that arrives first therefore waits a moment and then answers normally. They fail only in these cases:

| Case                                  | API   | MCP                                                      |
| ------------------------------------- | ----- | -------------------------------------------------------- |
| The tab's version is missing or older | `409` | Doesn't apply                                            |
| A step threw                          | `503` | An error saying the data is safe but couldn't be updated |
| The data is newer than the server     | `503` | An error saying this version of the app is out of date   |

### Restoring an older export

**Recommended: upgrade it before storing it,** as described above. Storing it in its old folder and setting the version back would also work, but for a moment it would let tabs on that older code write again, and it would overwrite a backup.

## Rollout

The first upgrade, from version 0 to 1, only moves the data: each collection goes from `users/{uid}` to `data/v1` unchanged. It is a breaking change to live data, so it gets its own PR and runs through the mechanism above instead of a separate script.

**Before it:** #887, #921 and #899 (so an unreadable record is reported and never overwritten), then #886, #893 and #901 (so there is a backup to restore). Each of the steps below is its own PR:

1. **One place for paths.** All reads and writes build their paths through one helper per SDK, still at version 0. A lint rule blocks a hand-written `users/…` path. Nothing changes for the user.
2. **The mechanism.** The steps, `ensureDataVersion`, the API header, the app shell's check and the reload screen, with `DATA_VERSION` still 0. It is tested with made-up steps.
3. **The move to `data/v1`,** with the sample data, test-user setup and staging seed script written to the new place, and export and restore recording the version.
4. **The rules,** once step 3 is live in production.
5. **`AGENTS.md`,** where "Firebase Schema Migrations" points here, and the owner-only manual path from #901 goes away.

The rules come after the move because they take access away: deployed first, they would block every save by the code then in production ([Deploying the Database Rules](database-rules-deployment.md#deploying-to-production)). In between, a tab from before the move could still save to the version 0 paths, where nothing reads it any more. So for step 3 the owner exports their data, closes every tab on every device, opens the new release once, checks the figures, and then approves the production rules. No later version needs a rules change of this kind.
