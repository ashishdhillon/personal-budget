import { describe, expect, it } from "vitest";

import { computeRunningBalances } from "@/components/ledger-transactions/running-balances";
import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import { calculateLedgerBalance } from "@/lib/reconciliation/ledger-balance";

function makeTransaction(
  overrides: Partial<BudgetLedgerTransaction> = {},
): BudgetLedgerTransaction {
  return {
    amount: 100,
    createdAt: new Date("2026-12-02T12:00:00.000Z"),
    date: "2026-12-02",
    description: "deposit",
    id: "tx-1",
    ledgerId: "ledger-1",
    order: "V",
    type: BudgetLedgerTransactionType.Deposit,
    ...overrides,
  };
}

// Spend $25 from an empty ledger, then deposit $100 the next day (#715).
const overspent = [
  makeTransaction({
    amount: 25,
    date: "2026-12-01",
    description: "groceries",
    id: "tx-expense",
    type: BudgetLedgerTransactionType.Expense,
  }),
  makeTransaction(),
];

describe("computeRunningBalances", () => {
  it("shows a negative balance after overspending", () => {
    expect(computeRunningBalances(overspent)[0]?.runningBalance).toBe(-25);
  });

  it("ends on the ledger's total balance", () => {
    const { cashBalance, investmentBalance } = calculateLedgerBalance({
      ledger: { cashCap: undefined },
      transactions: overspent,
    });
    expect(computeRunningBalances(overspent).at(-1)?.runningBalance).toBe(
      cashBalance + investmentBalance,
    );
  });

  it("lists same-day transactions in their display order", () => {
    const sameDay = [
      makeTransaction({ order: "l" }),
      makeTransaction({
        amount: 40,
        id: "tx-expense",
        order: "V",
        type: BudgetLedgerTransactionType.Expense,
      }),
    ];
    expect(computeRunningBalances(sameDay).map((tx) => tx.id)).toEqual([
      "tx-expense",
      "tx-1",
    ]);
  });
});
