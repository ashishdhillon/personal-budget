import { describe, expect, it } from "vitest";

import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  calculateLedgerBalance,
  groupLedgerDays,
} from "@/lib/reconciliation/ledger-balance";

function makeTransaction(
  overrides: Partial<BudgetLedgerTransaction> = {},
): BudgetLedgerTransaction {
  return {
    amount: 100,
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    date: "2026-12-02",
    description: "deposit",
    id: "tx-deposit",
    ledgerId: "ledger-1",
    order: "V",
    type: BudgetLedgerTransactionType.Deposit,
    ...overrides,
  };
}

function makeExpense(
  overrides: Partial<BudgetLedgerTransaction> = {},
): BudgetLedgerTransaction {
  return makeTransaction({
    description: "expense",
    id: "tx-expense",
    type: BudgetLedgerTransactionType.Expense,
    ...overrides,
  });
}

describe("calculateLedgerBalance — balances settle once per day", () => {
  // Full cash, then a $1,200 overspend and the $1,200 deposit that covers it,
  // both on one day.
  function settle(expenseOrder: string, depositOrder: string) {
    return calculateLedgerBalance({
      ledger: { cashCap: 1000 },
      startingCashBalance: 1000,
      transactions: [
        makeExpense({ amount: 1200, order: expenseOrder }),
        makeTransaction({ amount: 1200, order: depositOrder }),
      ],
    });
  }

  it("refills cash with no buy when the expense was entered first", () => {
    expect(settle("V", "l")).toEqual({
      cashBalance: 1000,
      investmentBalance: 0,
    });
  });

  it("refills cash with no buy when the deposit was entered first", () => {
    expect(settle("l", "V")).toEqual({
      cashBalance: 1000,
      investmentBalance: 0,
    });
  });

  it("never sells investments on a day that nets positive", () => {
    // The $300 expense alone is more than the $100 cash, but the $400 deposit
    // the same day covers it: the day adds $100 to cash.
    const result = calculateLedgerBalance({
      ledger: { cashCap: 1000 },
      startingCashBalance: 100,
      startingInvestmentBalance: 500,
      transactions: [
        makeExpense({ amount: 300, order: "V" }),
        makeTransaction({ amount: 400, order: "l" }),
      ],
    });
    expect(result).toEqual({ cashBalance: 200, investmentBalance: 500 });
  });

  it("sells only the shortfall on a day that nets negative", () => {
    // The day nets -$300 against $100 of cash, so $200 comes from investments.
    // Expense first would sell $300 and the deposit would then refill cash.
    const result = calculateLedgerBalance({
      ledger: { cashCap: 1000 },
      startingCashBalance: 100,
      startingInvestmentBalance: 500,
      transactions: [
        makeExpense({ amount: 400, order: "V" }),
        makeTransaction({ amount: 100, order: "l" }),
      ],
    });
    expect(result).toEqual({ cashBalance: 0, investmentBalance: 300 });
  });

  it("changes nothing on a day that nets zero", () => {
    const result = calculateLedgerBalance({
      ledger: { cashCap: 1000 },
      startingCashBalance: 100,
      startingInvestmentBalance: 500,
      transactions: [
        makeExpense({ amount: 250, order: "V" }),
        makeTransaction({ amount: 250, order: "l" }),
      ],
    });
    expect(result).toEqual({ cashBalance: 100, investmentBalance: 500 });
  });
});

describe("groupLedgerDays", () => {
  it("nets each day's deposits against its expenses, days in order", () => {
    const days = groupLedgerDays([
      makeTransaction({ amount: 50, date: "2026-12-03", id: "tx-late" }),
      makeExpense({ amount: 30.1, order: "V" }),
      makeTransaction({ amount: 10.2, order: "l" }),
    ]);
    expect(days.map(({ date, net }) => ({ date, net }))).toEqual([
      { date: "2026-12-02", net: -19.9 },
      { date: "2026-12-03", net: 50 },
    ]);
  });

  it("lists a day's transactions in display order", () => {
    const [day] = groupLedgerDays([
      makeTransaction({ order: "l" }),
      makeExpense({ order: "V" }),
    ]);
    expect(day?.transactions.map((tx) => tx.id)).toEqual([
      "tx-expense",
      "tx-deposit",
    ]);
  });
});
