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
    date: new Date(2026, 11, 2),
    description: "deposit",
    id: "tx-1",
    ledgerId: "ledger-1",
    type: BudgetLedgerTransactionType.Deposit,
    ...overrides,
  };
}

// Spend $25 from an empty ledger, then deposit $100 the next day (#715).
const overspent = [
  makeTransaction({
    amount: 25,
    date: new Date(2026, 11, 1),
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
      cashCap: undefined,
      transactions: overspent,
    });
    expect(computeRunningBalances(overspent).at(-1)?.runningBalance).toBe(
      cashBalance + investmentBalance,
    );
  });

  it("puts a same-day deposit before an expense, as the balance does", () => {
    const sameDay = [
      makeTransaction({
        amount: 40,
        date: new Date(2026, 11, 2, 9),
        id: "tx-expense",
        type: BudgetLedgerTransactionType.Expense,
      }),
      makeTransaction({ date: new Date(2026, 11, 2, 18) }),
    ];
    expect(computeRunningBalances(sameDay).map((tx) => tx.id)).toEqual([
      "tx-1",
      "tx-expense",
    ]);
  });
});
