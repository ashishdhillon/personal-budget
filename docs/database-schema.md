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

Timestamps are stored as ISO 8601 strings (e.g. `"2024-01-15T00:00:00.000Z"`). This format is human-readable in the Firebase console, sorts lexicographically, and round-trips through `new Date()` without loss of precision.

## Path Tree

```
/users/{uid}/
  budgetLedgers/
    {ledgerId}/
      name              string        Required. Display name (e.g. "Car Maintenance")
      cashCap           number|null   Optional. Max liquid balance; excess is marked for investment

  budgetLedgerTransactions/
    {ledgerId}/
      {transactionId}/
        type            string        "deposit" | "expense"
        date            string        ISO 8601 timestamp
        amount          number        Transaction amount; sign is not enforced by the schema layer
        description     string        Free-text description

  budgetLedgerSavingsGoals/
    {ledgerId}/
      {goalId}/
        name            string        Display name (e.g. "Emergency Fund")
        targetAmount    number        Total amount to save toward this goal
        fundedAmount    number        Amount currently funded
        priority        number        Integer; lower value = higher priority

  annuities/
    {annuityId}/
      name              string        Display name (e.g. "Netflix")
      monthlyAmount     number        Monthly payment or liability amount
      startDate         string        ISO 8601 timestamp; first payment date
      durationMonths    number|null   Optional. Total number of months; null = indefinite

  investmentAccounts/
    {accountId}/
      name              string        Display name (e.g. "Vanguard Brokerage")
      currentPercent    number        Current share of the portfolio, as a percentage. Not displayed or asked for; holdings added in the app store 0
      targetPercent     number        Target share of the portfolio, as a percentage

  reconciliationAccounts/
    {accountId}/
      name              string        Display name (e.g. "Chase Checking")
      tier              string        "short-term" | "reserve" | "long-term" | "investment"
      targetFloat       number|absent Balance to always keep in this account, 0 or more; optional for long-term accounts, absent for investment accounts

  reconciliationExpenses/
    {expenseId}/
      name              string        Display name (e.g. "Electric Bill")
      type              string        "statement-balance" (shown as "Short-term") | "running-balance" (shown as "Reserve") | "not-set-aside" (shown as "Don't set aside"; counts toward no tier target)
      typicalAmount     number        Expected typical charge amount

  settings/
    reconciliationPosture  string     Optional. "conservative" | "balanced" | "aggressive"; absent or unknown reads as "balanced"
```

## Security Rules

All paths under `/users/{uid}/` are readable and writable only by the authenticated user whose UID matches `{uid}`. All other paths deny access by default. See `firebase/database.rules.json`.

## Design Notes

- `budgetLedgerTransactions` and `budgetLedgerSavingsGoals` are nested under the ledger ID to keep related data co-located and to enable efficient Firebase queries scoped to a single ledger.
- `annuities`, `investmentAccounts`, `reconciliationAccounts`, and `reconciliationExpenses` are flat (not nested under another entity) because they are independent domain objects.
- Optional fields that Firebase cannot store as `undefined` are written as `null` in the Firebase layer and converted back to `undefined` in the domain layer by the serialization helpers.
