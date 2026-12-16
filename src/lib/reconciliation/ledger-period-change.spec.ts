import { describe, expect, it } from "vitest";

import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  balanceCents,
  calculateLedgerBalance,
} from "@/lib/reconciliation/ledger-balance";
import { calculateLedgerPeriodChange } from "@/lib/reconciliation/ledger-period-change";

const PERIOD_START = new Date(2026, 11, 1);

function makeTransaction(
  overrides: Partial<BudgetLedgerTransaction> = {},
): BudgetLedgerTransaction {
  return {
    amount: 100,
    date: new Date(2026, 11, 10),
    description: "transaction",
    id: "tx-1",
    ledgerId: "ledger-1",
    type: BudgetLedgerTransactionType.Deposit,
    ...overrides,
  };
}

const inPeriod = (tx: BudgetLedgerTransaction) => tx.date >= PERIOD_START;

const earlierDeposit = makeTransaction({
  amount: 500,
  date: new Date(2026, 10, 5),
  id: "tx-0",
});

describe("calculateLedgerPeriodChange", () => {
  it("reports deposit overflow past the cash cap as a buy", () => {
    const change = calculateLedgerPeriodChange({
      cashCap: 500,
      inPeriod,
      transactions: [earlierDeposit, makeTransaction({ amount: 1500 })],
    });
    expect(change.investmentChange).toBe(1500);
  });

  it("leaves a buy's overflow out of the cash change", () => {
    const change = calculateLedgerPeriodChange({
      cashCap: 600,
      inPeriod,
      transactions: [earlierDeposit, makeTransaction({ amount: 1500 })],
    });
    expect(change.cashChange).toBe(100);
  });

  it("reports an expense that draws on invested money as a sale", () => {
    const change = calculateLedgerPeriodChange({
      cashCap: 200,
      inPeriod,
      transactions: [
        earlierDeposit,
        makeTransaction({
          amount: 250,
          type: BudgetLedgerTransactionType.Expense,
        }),
      ],
    });
    expect(change.investmentChange).toBe(-50);
  });

  it("reports no movement when the period stays within cash", () => {
    const change = calculateLedgerPeriodChange({
      cashCap: 1000,
      inPeriod,
      transactions: [
        earlierDeposit,
        makeTransaction({
          amount: 75,
          type: BudgetLedgerTransactionType.Expense,
        }),
      ],
    });
    expect(change.investmentChange).toBe(0);
  });

  it("ignores transactions outside the period", () => {
    const change = calculateLedgerPeriodChange({
      cashCap: 100,
      inPeriod,
      transactions: [earlierDeposit],
    });
    expect(change).toEqual({ cashChange: 0, investmentChange: 0 });
  });

  it("adds up to the change in each balance across the period", () => {
    const before = [
      earlierDeposit,
      makeTransaction({
        amount: 0.1,
        date: new Date(2026, 10, 20),
        id: "tx-01",
      }),
    ];
    const during = [
      makeTransaction({ amount: 333.33, id: "tx-1" }),
      makeTransaction({
        amount: 0.2,
        date: new Date(2026, 11, 12),
        id: "tx-2",
        type: BudgetLedgerTransactionType.Expense,
      }),
      makeTransaction({
        amount: 900,
        date: new Date(2026, 11, 20),
        id: "tx-3",
        type: BudgetLedgerTransactionType.Expense,
      }),
    ];
    const start = calculateLedgerBalance({
      cashCap: 400,
      transactions: before,
    });
    const end = calculateLedgerBalance({
      cashCap: 400,
      transactions: [...before, ...during],
    });
    const change = calculateLedgerPeriodChange({
      cashCap: 400,
      inPeriod,
      transactions: [...before, ...during],
    });
    expect(change).toEqual({
      cashChange: balanceCents(end.cashBalance - start.cashBalance),
      investmentChange: balanceCents(
        end.investmentBalance - start.investmentBalance,
      ),
    });
  });

  it("counts an overspend in the period as a fall in cash", () => {
    const change = calculateLedgerPeriodChange({
      cashCap: 1000,
      inPeriod,
      transactions: [
        earlierDeposit,
        makeTransaction({
          amount: 800,
          type: BudgetLedgerTransactionType.Expense,
        }),
      ],
    });
    expect(change.cashChange).toBe(-800);
  });

  it("counts a deposit that repays overspent cash as a rise in cash", () => {
    const change = calculateLedgerPeriodChange({
      cashCap: 1000,
      inPeriod,
      transactions: [
        makeTransaction({
          amount: 300,
          date: new Date(2026, 10, 5),
          id: "tx-0",
          type: BudgetLedgerTransactionType.Expense,
        }),
        makeTransaction({ amount: 200 }),
      ],
    });
    expect(change.cashChange).toBe(200);
  });

  it("keeps every deposit in cash when the ledger has no cash cap", () => {
    const change = calculateLedgerPeriodChange({
      cashCap: undefined,
      inPeriod,
      transactions: [earlierDeposit, makeTransaction({ amount: 5000 })],
    });
    expect(change.investmentChange).toBe(0);
  });
});
