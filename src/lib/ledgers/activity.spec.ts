import { describe, expect, it } from "vitest";

import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import { latestActivityByLedger } from "@/lib/ledgers/activity";

function makeTransaction(
  overrides: Partial<BudgetLedgerTransaction> = {},
): BudgetLedgerTransaction {
  return {
    id: "tx-1",
    ledgerId: "ledger-1",
    type: BudgetLedgerTransactionType.Deposit,
    date: "2026-11-01",
    amount: 42,
    description: "Paycheck",
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
    ...overrides,
  };
}

describe("latestActivityByLedger", () => {
  it("returns no entries when there are no transactions", () => {
    expect(latestActivityByLedger([])).toEqual({});
  });

  it("picks the most recent transaction per ledger regardless of order", () => {
    const result = latestActivityByLedger([
      makeTransaction({ id: "a", date: "2026-11-01" }),
      makeTransaction({ id: "b", date: "2026-12-05", amount: 75 }),
      makeTransaction({ id: "c", date: "2026-11-20" }),
    ]);
    expect(result["ledger-1"]).toEqual({ date: "2026-12-05", amount: 75 });
  });

  it("signs an expense negative", () => {
    const result = latestActivityByLedger([
      makeTransaction({
        type: BudgetLedgerTransactionType.Expense,
        amount: 19.5,
      }),
    ]);
    expect(result["ledger-1"]?.amount).toBe(-19.5);
  });

  it("keeps each ledger's activity separate", () => {
    const result = latestActivityByLedger([
      makeTransaction({ ledgerId: "ledger-1", amount: 10 }),
      makeTransaction({ ledgerId: "ledger-2", amount: 20 }),
    ]);
    expect([result["ledger-1"]?.amount, result["ledger-2"]?.amount]).toEqual([
      10, 20,
    ]);
  });

  it("breaks a same-day tie in favour of the higher id when it comes first", () => {
    const result = latestActivityByLedger([
      makeTransaction({ id: "-Nb", amount: 40 }),
      makeTransaction({ id: "-Na", amount: 5 }),
    ]);
    expect(result["ledger-1"]?.amount).toBe(40);
  });

  it("picks the same-day transaction entered last", () => {
    const result = latestActivityByLedger([
      makeTransaction({
        id: "-Na",
        type: BudgetLedgerTransactionType.Expense,
        amount: 5,
        order: "l",
      }),
      makeTransaction({
        id: "-Nb",
        amount: 40,
        order: "V",
      }),
    ]);
    expect(result["ledger-1"]?.amount).toBe(-5);
  });

  it("picks a later day over a higher id", () => {
    const result = latestActivityByLedger([
      makeTransaction({ id: "-Nb", date: "2026-11-01", amount: 5 }),
      makeTransaction({ id: "-Na", date: "2026-11-02", amount: 40 }),
    ]);
    expect(result["ledger-1"]?.amount).toBe(40);
  });

  it("breaks a same-day tie in favour of the higher id when it comes last", () => {
    const result = latestActivityByLedger([
      makeTransaction({ id: "-Na", amount: 5 }),
      makeTransaction({ id: "-Nb", amount: 40 }),
    ]);
    expect(result["ledger-1"]?.amount).toBe(40);
  });
});
