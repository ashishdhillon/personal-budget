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

const PERIOD_START = "2026-12-01";

function makeTransaction(
  overrides: Partial<BudgetLedgerTransaction> = {},
): BudgetLedgerTransaction {
  return {
    amount: 100,
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    date: "2026-12-10",
    description: "transaction",
    id: "tx-1",
    ledgerId: "ledger-1",
    order: "V",
    type: BudgetLedgerTransactionType.Deposit,
    ...overrides,
  };
}

const inPeriod = (date: string) => date >= PERIOD_START;

const earlierDeposit = makeTransaction({
  amount: 500,
  date: "2026-11-05",
  id: "tx-0",
});

describe("calculateLedgerPeriodChange", () => {
  it("reports deposit overflow past the cash cap as a buy", () => {
    const change = calculateLedgerPeriodChange({
      ledger: { cashCap: 500 },
      inPeriod,
      transactions: [earlierDeposit, makeTransaction({ amount: 1500 })],
    });
    expect(change.investmentChange).toBe(1500);
  });

  it("leaves a buy's overflow out of the cash change", () => {
    const change = calculateLedgerPeriodChange({
      ledger: { cashCap: 600 },
      inPeriod,
      transactions: [earlierDeposit, makeTransaction({ amount: 1500 })],
    });
    expect(change.cashChange).toBe(100);
  });

  it("reports an expense that draws on invested money as a sale", () => {
    const change = calculateLedgerPeriodChange({
      ledger: { cashCap: 200 },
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
      ledger: { cashCap: 1000 },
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
      ledger: { cashCap: 100 },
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
        date: "2026-11-20",
        id: "tx-01",
      }),
    ];
    const during = [
      makeTransaction({ amount: 333.33, id: "tx-1" }),
      makeTransaction({
        amount: 0.2,
        date: "2026-12-12",
        id: "tx-2",
        type: BudgetLedgerTransactionType.Expense,
      }),
      makeTransaction({
        amount: 900,
        date: "2026-12-20",
        id: "tx-3",
        type: BudgetLedgerTransactionType.Expense,
      }),
    ];
    const start = calculateLedgerBalance({
      ledger: { cashCap: 400 },
      transactions: before,
    });
    const end = calculateLedgerBalance({
      ledger: { cashCap: 400 },
      transactions: [...before, ...during],
    });
    const change = calculateLedgerPeriodChange({
      ledger: { cashCap: 400 },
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
      ledger: { cashCap: 1000 },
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
      ledger: { cashCap: 1000 },
      inPeriod,
      transactions: [
        makeTransaction({
          amount: 300,
          date: "2026-11-05",
          id: "tx-0",
          type: BudgetLedgerTransactionType.Expense,
        }),
        makeTransaction({ amount: 200 }),
      ],
    });
    expect(change.cashChange).toBe(200);
  });

  // Cash is full; a $1,200 expense and the $1,200 deposit covering it, on one
  // day, net to zero: no sale and no buy, whatever the entry order.
  function sameDayChange(expenseOrder: string, depositOrder: string) {
    return calculateLedgerPeriodChange({
      ledger: { cashCap: 500 },
      inPeriod,
      transactions: [
        earlierDeposit,
        makeTransaction({
          amount: 1200,
          id: "tx-expense",
          order: expenseOrder,
          type: BudgetLedgerTransactionType.Expense,
        }),
        makeTransaction({ amount: 1200, order: depositOrder }),
      ],
    });
  }

  it("settles a same-day pair entered expense first as one net", () => {
    expect(sameDayChange("V", "l")).toEqual({
      cashChange: 0,
      investmentChange: 0,
    });
  });

  it("settles a same-day pair entered deposit first as one net", () => {
    // Applied one at a time, the deposit would overflow $1,200 into
    // investment and the expense would then sell $700 of it.
    expect(sameDayChange("l", "V")).toEqual({
      cashChange: 0,
      investmentChange: 0,
    });
  });

  it("keeps every deposit in cash when the ledger has no cash cap", () => {
    const change = calculateLedgerPeriodChange({
      ledger: { cashCap: undefined },
      inPeriod,
      transactions: [earlierDeposit, makeTransaction({ amount: 5000 })],
    });
    expect(change.investmentChange).toBe(0);
  });
});

describe("calculateLedgerPeriodChange — a cash cap change applies going forward", () => {
  it("keeps an earlier period's split when the cap changes after it", () => {
    // November's $500 deposit settles under the $200 cap in force then.
    expect(
      calculateLedgerPeriodChange({
        inPeriod: (date) => date < PERIOD_START,
        ledger: {
          cashCap: 1000,
          priorSettings: { "2026-12-01": { cashCap: 200 } },
        },
        transactions: [earlierDeposit, makeTransaction({ amount: 300 })],
      }),
    ).toEqual({ cashChange: 200, investmentChange: 300 });
  });
});
