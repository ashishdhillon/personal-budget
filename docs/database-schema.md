---
type: Schema
title: Firebase Realtime Database Schema
description: Path structure, field formats, and security rules for all user data in the Firebase Realtime Database.
resource: firebase/database.rules.json
tags: [firebase, schema, persistence, security-rules]
---

# Firebase Realtime Database Schema

## Multi-User Extensibility

All user data is stored under `/users/{uid}/...`. This path prefix ensures every read and write is scoped to a single authenticated user. Future features — shared budgets, household accounts, delegated access — can be layered on without restructuring existing paths; a new top-level key (e.g. `/households/{householdId}/`) can be added alongside `/users/` without touching any existing data.

Timestamps are stored as ISO 8601 strings (e.g. `"2024-01-15T00:00:00.000Z"`). This format is human-readable in the Firebase console, sorts lexicographically, and round-trips without loss of precision through `formatIsoTimestamp` / `parseIsoTimestamp` in `@/lib/dates`.

A transaction's `date` is not a timestamp but a calendar day, `"YYYY-MM-DD"`, with no time or timezone. Never parse it with `new Date()`, which reads it as UTC midnight; use the helpers in `src/lib/calendar-day.ts` (see Design Notes).

## Path Tree

```
/users/{uid}/
  budgetLedgers/
    {ledgerId}/
      name              string        Required. Display name (e.g. "Car Maintenance")
      cashCap           number|null   Optional. Max liquid balance; excess is marked for investment
      priorSettings/    map|absent    Optional. The cash cap in force before each change to it, keyed by the day the change took effect; absent until the cap first changes
        {YYYY-MM-DD}/
          cashCap       number|false  The cap in force until that day; false for no cap (RTDB drops nulls and empty objects)

  budgetLedgerTransactions/
    {ledgerId}/
      {transactionId}/
        type            string        "deposit" | "expense"
        date            string        Picked calendar day, "YYYY-MM-DD" (no time or timezone)
        amount          number        Transaction amount; sign is not enforced by the schema layer
        description     string        Free-text description
        createdAt       string        UTC ISO 8601 timestamp (`…Z`, milliseconds) of when it was entered; set once on save
        order           string        Fractional order key (base-62 digits, never ending in "0"); orders transactions on the same date
        goalId          string|absent  Optional. A goal in budgetLedgerSavingsGoals/{ledgerId}. On an expense, the goal it was a purchase for: set on every goal purchase, the final one included, and kept after the goal closes; a moved goal's transfer out names its old-ledger record. On a deposit, the goal whose funding it brought in when the goal moved to this ledger (`isGoalTransferIn`), which that deposit funds alone
        transferId      string|absent  Optional. Shared by the two halves of a moved goal's funding transfer (`isGoalTransfer`): the expense in the old ledger and the deposit in the new one. The app shows both read-only, so they are never edited or deleted apart
        notes           string|absent  Optional. Longer detail kept with the expense, such as a booking reference; description stays the short label. Set from a goal purchase's notes and editable from the ledger's edit dialog or the goal's page; absent when blank, and removed when cleared

  budgetLedgerSavingsGoals/
    {ledgerId}/
      {goalId}/
        name            string        Display name (e.g. "Emergency Fund")
        targetAmount    number        Total amount to save toward this goal
        priority        number        Integer; lower value = higher priority. Open goals are numbered 1..n; a closed goal keeps its last value, which no longer counts
        createdAt       string|absent Optional. Calendar day the goal was created, or moved to this ledger, "YYYY-MM-DD"; it takes funding from this day on. Absent reads as open from the ledger's start
        kind            string|absent "single" or "multi". A single-purchase goal closes when its purchase is recorded; a multi-purchase goal stays open until closed by hand. Absent reads as "multi" for a goal with purchases and "single" otherwise
        closedAt        string|absent Optional. Calendar day the goal closed, "YYYY-MM-DD"; absent while the goal is open
        deletedAt       string|absent Optional. Calendar day the goal was deleted, or moved out of this ledger, "YYYY-MM-DD". A deleted goal is kept, closed, so its ledger's past funding replays unchanged; the app's reads leave it out
        movedGoalId     string|absent Optional. On the record a goal leaves behind when it moves out: the goal's own id. This ledger's transactions naming that id between the record's createdAt and deletedAt belong to the record
        closedPeriods/  map|absent    Optional. Earlier closings that were reopened, keyed by their closedAt; absent when none
          {closedAt}/
            closedAt      string      Calendar day it closed, "YYYY-MM-DD"
            reopenedAt    string      Calendar day it reopened, "YYYY-MM-DD"; open again from this day
        priorSettings/  map|absent    Optional. The settings in force before each change to priority or targetAmount, keyed by the day the change took effect; absent until a setting first changes
          {YYYY-MM-DD}/
            priority      number      The priority in force before that day
            targetAmount  number      The target in force before that day
        purchases/      map|absent    Optional. Money spent on the goal so far, one entry per purchase; absent when none
          {purchaseId}/
            amount        number      Amount spent
            date          string      Calendar day of the purchase, "YYYY-MM-DD"
            transactionId string|absent  Optional. The ledger expense in budgetLedgerTransactions/{ledgerId} that recorded it

  annuities/
    {annuityId}/
      name              string        Display name (e.g. "Webflix")
      monthlyAmount     number        Monthly payment or liability amount
      startDate         string        ISO 8601 timestamp; first payment date
      durationMonths    number|null   Optional. Total number of months; null = indefinite

  investmentAccounts/
    {accountId}/
      name              string        Display name (e.g. "Rearguard Brokerage")
      targetPercent     number        Target share of the portfolio, as a percentage

  reconciliationAccounts/
    {accountId}/
      name              string        Display name (e.g. "Pursue Checking")
      tier              string        "short-term" | "reserve" | "long-term" | "investment"
      targetFloat       number|absent Balance to always keep in this account, 0 or more; optional for long-term accounts, absent for investment accounts

  creditCards/
    {cardId}/
      name              string        Display name (e.g. "Rewards Card")

  reconciliationExpenses/
    {expenseId}/
      name              string        Display name (e.g. "Electric Bill")
      cardId            string|absent Credit card the expense is charged to; its type is then "not-set-aside"
      type              string        "statement-balance" (counts toward Short-term) | "not-set-aside" (counts toward no tier target) | "running-balance" (older expenses only; counts toward Reserve)
      isFixed           boolean|absent True when the amount is the same every month, so /reconcile uses typicalAmount without asking; absent (older expenses) counts as false
      typicalAmount     number        Expected typical charge amount, or the exact amount of a fixed expense

  reconciliations/
    {YYYY-MM}/                                  One saved reconciliation per month (key validated by the rules)
      savedAt                     string        UTC ISO 8601 timestamp (`…Z`) of the last save; a record without a valid one reads as unsaved
      alreadyInvestedThisMonth    number        Contributions already made to holdings that month (>= 0)
      accountBalances             map|absent    {reconciliationAccountId: number} entered cash-account balances
      cardBalances                map|absent    {creditCardId: {statementBalance, totalBalance}} entered card balances, money owed positive; either is absent while blank
      expenseAmounts              map|absent    {reconciliationExpenseId: number} entered expense amounts, and the amounts used for fixed expenses (see `isFixed` below)
      holdingBalances             map|absent    {investmentAccountId: number} entered holding balances
      result                      object|absent Computed at save time; absent when the entries were incomplete
        recommendedInvestment     number        Still to invest (+ buy) or to sell (-), after posture
        investmentMargin          number        Market movement against the ledgers' month-start investment portions
        grossInvestmentTarget     number        Sum of the ledgers' investment targets for the month
        ledgerCash                number        Ledger cash portions earmarked in long-term cash; an overspent ledger counts as zero
        cashGap                   number|absent Cash still missing after the recommended trade (>= 0); absent on months saved before it was stored
        unallocatedCash           number        Long-term cash beyond its floats and ledger cash; 0 when there is a gap
        cashBalances              object        {shortTerm, reserve, longTerm} entered balances per tier
        tierTargets               object        {shortTerm, reserve, longTerm} target balance per tier
        tierTransfers             array|absent  [{amount, from, to}], tiers as in reconciliationAccounts
        holdingAllocations        map|absent    {investmentAccountId: number} split of a recommended buy
        trade                     object|absent The figures `recommendedInvestment` was worked out from, in cents; absent on months saved before it was stored
          posture                 string        The posture the trade was worked out under, as in settings/reconciliationPosture
          rule                    string        The posture rule's branch that decided the trade: "aggressiveBuy" | "aggressiveSale" | "balancedBuy" | "balancedNone" | "balancedSale" | "conservativeBuy" | "conservativeSale" | "noLedgers"
          amount                  number        Same as recommendedInvestment
          ledgerTarget            number|absent What the ledgers call for (+ buy, - sell); absent when there were no ledgers
          margin                  number        investmentMargin: ahead (+) or behind (-) before this month's trades
          ahead                   number        How far investments are above the ledgers' month-end portions, before this month's contributions (>= 0)
          alreadyInvestedThisMonth number       Contributions already made that month (>= 0)
          cashGap                 number        Cash missing before the trade (>= 0)

  settings/
    reconciliationPosture  string     Optional. "conservative" | "balanced" | "aggressive"; absent or unknown reads as "balanced"
```

## Security Rules

All paths under `/users/{uid}/` are readable and writable only by the authenticated user whose UID matches `{uid}`. All other paths deny access by default. See `firebase/database.rules.json`, and [Deploying the Database Rules](database-rules-deployment.md) for how it reaches each project. `reconciliations/{month}` adds a `.validate` rule that the key is a `YYYY-MM` month.

## Design Notes

Whether a breaking change to this schema needs a migration depends on the launch status in the "Firebase Schema Migrations" section of [`AGENTS.md`](../AGENTS.md). Until launch, stored data is ephemeral and a breaking change updates the seed profiles in `src/server/test-user/staging-profiles.ts` to the new shape instead.

- `budgetLedgerTransactions` and `budgetLedgerSavingsGoals` are nested under the ledger ID to keep related data co-located and to enable efficient Firebase queries scoped to a single ledger.
- `annuities`, `creditCards`, `investmentAccounts`, `reconciliationAccounts`, and `reconciliationExpenses` are flat (not nested under another entity) because they are independent domain objects.
- `reconciliations` is keyed by month rather than a push id, so saving a month overwrites it and the saved months read back in order as history (net worth and allocation over time). A save names the `savedAt` of the copy it was edited from. If the month has been saved again since, the save is refused with a 409 and nothing changes. The app reads and writes it only through `/api/reconciliations/{month}`, except that `/api/investments` also reads the month's entries, and every saved month to find the latest holding balances. `/api/investments` never reads `result`: `deriveMonth` (`src/server/data/derive-month.ts`) runs the month's entries through `calculateReconciliation`, the engine /reconcile runs, with today's accounts, cards, expenses, holdings, posture and ledger figures, so a change to any of them shows on Investments the next time it loads its figures (at once for a posture or holding changed there), without saving the month again. It works the month out under every posture, so the posture picker can preview each one's trade (`recommendation.tradeByPosture`); nothing about it is stored. Fixed expenses count there at their current amounts, where /reconcile keeps a past month's saved amounts, so the two can differ for a past month; Investments asks only for the current month. Collections that are empty are dropped by RTDB and read back as empty. Adding it needed no migration. Neither did requiring `savedAt` to be a UTC timestamp, the only form the app has ever written. `result.cashGap` was added later, also without one: a result without it can hold a negative long-term target or `unallocatedCash`, so the reader works out the gap, long-term target, unallocated cash and transfers again from the saved figures. Long-term floats weren't counted or saved on those months, so their unallocated cash doesn't subtract them. `result.trade` was added later still, also without a migration, to record the figures behind a saved recommendation. A `trade` that can't be read, or whose `rule` doesn't fit its `ledgerTarget` (only `noLedgers` has none), is dropped rather than losing the month.
- `investmentAccounts` stores only each holding's target. Its current share is derived, never stored: `/api/investments` takes, from the months saved up to the one viewed, the latest with a balance for every one of today's holdings, or else the latest with a balance for any of them (such as after a holding is added), and works out each holding's share of the balances saved for today's holdings. A balance saved for a holding deleted since is left out of the total. A holding with no balance that month gets no share, and the page then doesn't compare the others' shares with their targets, since they cover only some holdings. An older record may still hold a `currentPercent` from before it was derived; readers ignore it, and it needed no migration because the app was pre-launch.
- `creditCards` is separate from `reconciliationAccounts` so that money owed on a card can never be added to a cash total. The client reads and writes it only through `/api/credit-cards` (`/api/investments` also reads it on the server), so cards load on request while expenses update live: when an expense names a card the app hasn't loaded, it loads the cards again before treating that card as deleted. A card's balances are entered each month and saved in `cardBalances`: the statement balance still owed counts toward the Short-term target and the rest of the total balance toward Reserve. Deleting a card clears `cardId` on the expenses charged to it and sets their type to `statement-balance`. An expense can still name a deleted card if another tab saved it late; readers treat that as a `statement-balance` expense with no card.
- `creditCards`, `cardId` and `cardBalances` were added without a migration. Expenses saved before them keep their type: `running-balance`, or `not-set-aside` without a `cardId`, still counts as it did until the user edits the expense. The app no longer writes either.
- `isFixed` was added without a migration. Saving the current month again stores a fixed expense's current amount. A past month keeps the amount it was saved with, however often it is saved, and takes the current one only if it has none.
- A saved reconciliation keys its balances by account, card, expense and holding id only; it does not copy names, tiers, expense types or holding details. `expenseAmounts` can include an amount entered before its expense became `not-set-aside`, which counts toward no target, so take the targets from `result.tierTargets` rather than adding up the amounts. A month whose accounts were later renamed, re-tiered or deleted can be broken down by tier only through `result.cashBalances`, which only complete saves carry. A record without `result` is a partial save, and history charts should skip it.
- A transaction's `date` is the calendar day the user picked, stored as `YYYY-MM-DD`, so it reads as the same day in every timezone and sorts and compares as a string. It used to be an ISO timestamp: deposits stored UTC midnight and expenses the browser's local midnight, so dates shifted a day depending on timezone (#659). The change needed no migration because no real data was stored yet; the reader rejects the old timestamps, so re-seed a staging test user (`/test-user`) that still has them. Balances settle once per day: each day's deposits minus its expenses are applied as one net amount (a positive net is split like a deposit, a negative one deducted like an expense), so the order of transactions within a day never changes a balance. Goal funding (below) replays the ledger by the same days. A goal purchase is an expense that names its goal in `goalId` (#754). The running-balance column shows the total (cash plus invested) after each row, which the order within a day cannot change except to show a passing negative. Transactions on the same day display by `order`, then by push id when two keys are equal, so the order is the same every time. `order` is a fractional key (`src/lib/ledgers/order-key.ts`): base-62 digits read as a fraction, which compare as plain strings and always leave room for a key between two others. A new transaction gets a key after the last one on its day, so same-day transactions are listed in the order they were entered, and one backdated to an earlier day lands at the end of that day. Editing a transaction's date gives it a key at the end of its new day; editing anything else keeps its key. Reordering (#748) will only rewrite the moved transaction's key, between its new neighbours, and changes only the display order, never a balance. Sorting never reads `createdAt`, which just records when the transaction was entered. Two saves on one day at the same moment can get equal keys; the push id breaks the tie. Requiring `createdAt` and `order` needed no migration pre-launch; the reader skips a record without them, so re-seed a staging test user (`/test-user`) saved before them.
- A savings goal is paid for in one or more `purchases` (#742). A purchase recorded in the app is also an expense in the goal's ledger, linked by `transactionId`, and the expense names its goal in `goalId`, so code that reads only transactions can tell a goal purchase from other spending; editing that expense, from the ledger or the goal's page, updates the purchase, and deleting it removes the purchase. A purchase without a `transactionId` is reserved for purchases planned ahead (#402). A goal purchase keeps its short summary in the expense's `description` and longer detail in its `notes`. `purchases` was added without a migration, as an optional map that existing goals read as empty.
- A ledger's cash cap applies only from the day it changes (#750). Each day settles with the cap in force that day (`cashCapOn` in `src/lib/ledgers/cash-cap.ts`): the current `cashCap` from the latest change on, and before that the cap recorded in `priorSettings` under the first change after the day. A change applies from the day it was made, the whole of that day included, as for goals (the replay works in whole days), so it re-splits that day's deposits but never an earlier day's; past cash and invested balances, past months' investment targets and past month figures keep the split they had. Every write of the cap records the cap it replaces under the change day (`withCashCapRecorded`); several changes on one day keep the cap from before the first, a change dated before the latest recorded one, as when two clients in different timezones date the same moment a day apart, takes effect with that change (`cashCapChangeDay`) so the history stays in order, and the server writes only that day's entry. The change day comes from the client (`changedOn` on `PATCH /api/ledgers/{id}` and the `update_ledger` MCP tool, required with `cashCap`), since only it knows the user's timezone; the server accepts only a day that is today in some timezone (`isTodaySomewhere`). It can't know the user's timezone, so this bounds a wrong date to about a day either side rather than ruling it out. A month's figures report the cap in force at the end of the month. Moving an entry's key to an earlier day would make that change apply from then, so a later change can be made retroactive without a migration, though the app has no way to do so yet. Like a goal's, each entry is a whole snapshot of the ledger's settings, so a setting added later goes in as an optional field older entries lack (#744). `priorSettings` was added without a migration: a ledger without it uses its current cap on every day. Changing the cap never moves money already split between cash and investments; it changes only how later days settle.
- A goal's funding is not stored (#763). It is derived by replaying its ledger's transactions a calendar day at a time (`computeLedgerGoalFunding` in `src/lib/goal-ledger-funding.ts`), so editing or deleting any past transaction, or closing a goal, re-derives every goal's funding, and the app's pages and the MCP tools all read the same figures. Each day, the day's net (deposits less expenses that are not goal purchases) settles on the ledger's unassigned money: the ledger's balance, cash and invested, less every goal's unspent funding. The whole deposit counts, whatever the cash cap keeps in cash. A positive net first refills unassigned money below zero (an overspent ledger, or spending that ate into money set aside for goals), and the rest is shared among the goals open that day by priority with the Zipf weights of `allocateDeposit`, which hands out leftover cents deterministically; no goal takes more than its target, and what no goal can take stays unassigned. A negative net comes out of unassigned money, leaving goals' funding alone. Then each goal purchase spends its goal's funding, and what that funding can't cover comes out of unassigned money while the goal's funding rises to match its purchases, so funding is never below spent and later deposits never pay for a purchase twice. Then each goal closing that day keeps funding only for what it spent and returns the rest as a deposit would, refilling unassigned money below zero before the goals still open share it. A deposit that names a goal in `goalId` (`isGoalTransferIn`) is a moved goal's funding arriving with it: it funds that goal alone, up to its target, and any excess comes in as a deposit. Each day uses the priority and target in force that day: a change applies from the day it was made, the whole of that day included (the replay works in whole days), and never rewrites funding before it. Every rewrite of a goal records the settings a change replaces in `priorSettings` (`withSettingsRecorded` in `src/lib/goal-settings.ts`), including the priorities that close up when another goal closes, reopens, moves or is deleted, and the replay reads them back with `goalSettingsOn`. A goal that closes, moves or is deleted still shares that day's deposits at its old priority while the gap it leaves closes up that same day, so the next goal may share its number; the closing goal ranks ahead of it (`isClosing` in `reflowToLedgerGoals`), which keeps that day's split as it was. On the day a target comes down below the goal's funding, the goal keeps its new target (or what it spent, if more) and the rest is shared among the open goals, as at a closing. Unassigned money is never handed out later, so a new goal, or one whose target went up, fills only from later deposits and closings. `priorSettings` holds a whole snapshot per change, and a setting added later goes in as an optional field that older entries lack, so it extends without a migration (#744). Spent is the total of `purchases`, currently funded is funding less spent, left to fund is `targetAmount` less funding, and the remaining target shown on the goal is `targetAmount - spent`, negative once spending passes the target. A goal's funding may sit partly in the ledger's investments: purchases draw on cash first, then investments, so the app warns on a goal whose target is above its ledger's cash cap. The goal-ETA deposit rate averages what each day's deposits offered the goals in this replay, over the months since the first such day, so projections follow the same rule. Dropping the stored `fundedAmount` needed no migration pre-launch; a record that still has one is read without it and loses it on its next rewrite. `createdAt`, `closedPeriods`, `priorSettings`, `deletedAt` and `movedGoalId` were added without a migration: a goal without `priorSettings` uses its current settings on every day, and a goal without `createdAt` counts as open from the ledger's start.
- A goal is single- or multi-purchase (`kind`, #757). Recording the purchase of a single-purchase goal closes it; a multi-purchase goal is closed by hand. Any goal can become multi-purchase, even once closed; a goal can become single-purchase only while it has no purchases. Closing keeps the goal, with its purchases, and sets `closedAt`, rather than deleting it; the open goals' priorities close up the gap, and its unspent funding flows to them on that day as the ledger is replayed. Reopening clears `closedAt`, records the closed days in `closedPeriods`, and makes the goal the lowest-priority open goal; it takes no funding for the days it was closed, and fills again from the day it reopened. A goal closed and reopened on the same day keeps its funding. Closed goals take no part in priorities, funding projections or the ledger's goal list; the Goals page lists them under Completed Goals. `kind` and `closedAt` were added without a migration: a goal without them reads as open, and as multi-purchase if it has purchases (such a goal stayed open across purchases), single-purchase otherwise. A single-purchase goal closes on the day of its purchase, and moves its closing day with it when the purchase's date is edited (`purchaseClosingDay`); a goal never closes before it was created or last reopened. A reopened single-purchase goal with purchases can also be closed by hand. Rewrites of a ledger's goals keep fields the app does not know, and leave a goal it cannot read as stored. A goal moves to another ledger only while it has no purchases (moving one with purchases is #760): it goes last among the new ledger's open goals, the old ledger's open goals close up the gap, and its `createdAt` becomes the day of the move with no `closedPeriods` or `priorSettings`. The old ledger keeps the goal's history under a new id, as a goal deleted (and closed) on the day of the move, so the old ledger's past funding stays as it was. The goal's unspent funding moves with it as a dated transfer: an expense in the old ledger against that old-ledger record, which uses up its funding there, and a deposit in the new ledger with the goal's `goalId`, which funds the goal alone. The move and both halves are written in one transaction over the user's data (`moveGoalWithFunding` in `src/lib/goal-move-with-funding.ts`), so none lands without the others. The two halves share a `transferId` and show read-only in the ledger. The amount is the goal's funding at the end of the move day, replayed from the old ledger's transactions up to that day, so a deposit dated later stays behind; it is fixed at the move: editing the old ledger's earlier deposits afterwards doesn't change it. The old-ledger record keeps the goal's id in `movedGoalId`, so the transactions that named the goal while it was there still belong to that record if the goal moves on or comes back; a transfer in counts for a goal only from its `createdAt`. A closed goal moves the same way, stays closed, and has no funding to transfer. Deleting a goal applies from that day on, like every other change to a goal: the goal is kept, hidden, with `deletedAt` set to that day, and closes that day if it was open, so its unspent funding goes to the open goals then and its purchases stay its own. The app's reads (`withGoalFunding`, `useFundedSavingsGoals`) leave deleted goals out, and their purchases show in the ledger as a deleted goal's.
- Optional fields that Firebase cannot store as `undefined` are written as `null` in the Firebase layer and converted back to `undefined` in the domain layer by the serialization helpers.
