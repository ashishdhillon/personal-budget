import { describe, expect, it } from "vitest";

import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  calculateLedgerMonthFigures,
  type LedgerMonthFiguresInput,
  monthBounds,
} from "@/lib/reconciliation/ledger-month-figures";

const DECEMBER = {
  start: "2026-12-01",
  end: "2027-01-01",
};

function makeTransaction(
  overrides: Partial<BudgetLedgerTransaction> = {},
): BudgetLedgerTransaction {
  return {
    id: "tx-1",
    ledgerId: "ledger-1",
    type: BudgetLedgerTransactionType.Deposit,
    date: "2026-12-05",
    amount: 100,
    description: "deposit",
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
    ...overrides,
  };
}

function makeInput(
  overrides: Partial<LedgerMonthFiguresInput> = {},
): LedgerMonthFiguresInput {
  return {
    bounds: DECEMBER,
    ledger: { id: "ledger-1", name: "Primary", cashCap: 1000 },
    transactions: [],
    ...overrides,
  };
}

describe("monthBounds", () => {
  it("returns the month's first day as the start", () => {
    expect(monthBounds("2026-12")?.start).toBe("2026-12-01");
  });

  it("returns the next month's first day as the end", () => {
    expect(monthBounds("2026-11")?.end).toBe("2026-12-01");
  });

  it("rolls December's end into the next year", () => {
    expect(monthBounds("2026-12")?.end).toBe("2027-01-01");
  });

  it("keeps a year before 100 instead of mapping it to the 1900s", () => {
    expect(monthBounds("0026-12")?.end).toBe("0027-01-01");
  });

  it.each(["2026-13", "2026-1", "26-01", "2026-00", "december", ""])(
    "rejects %j",
    (month) => {
      expect(monthBounds(month)).toBeUndefined();
    },
  );
});

describe("calculateLedgerMonthFigures — balances", () => {
  it("reports the end-of-month cash and investment portions", () => {
    const figures = calculateLedgerMonthFigures(
      makeInput({
        transactions: [
          makeTransaction({
            id: "a",
            date: "2026-11-10",
            amount: 1200,
          }),
          makeTransaction({ id: "b", amount: 300 }),
        ],
      }),
    );
    expect([figures.cashBalance, figures.investmentBalance]).toEqual([
      1000, 500,
    ]);
  });

  it("moves the investment portion by exactly the month's target", () => {
    const transactions = [
      makeTransaction({
        id: "a",
        date: "2026-11-30",
        amount: 1300,
      }),
      makeTransaction({
        id: "b",
        type: BudgetLedgerTransactionType.Expense,
        date: "2026-12-01",
        amount: 1450,
      }),
      makeTransaction({
        id: "c",
        date: "2026-12-31",
        amount: 1600,
      }),
    ];
    const november = calculateLedgerMonthFigures(
      makeInput({ bounds: monthBounds("2026-11")!, transactions }),
    );
    const december = calculateLedgerMonthFigures(makeInput({ transactions }));
    expect(december.investmentBalance - november.investmentBalance).toBe(
      december.monthlyInvestmentTarget,
    );
  });

  it("carries the ledger's identity and cash cap onto the result", () => {
    const figures = calculateLedgerMonthFigures(makeInput());
    expect([figures.ledgerId, figures.ledgerName, figures.cashCap]).toEqual([
      "ledger-1",
      "Primary",
      1000,
    ]);
  });

  it("ignores transactions dated after the month", () => {
    const figures = calculateLedgerMonthFigures(
      makeInput({
        transactions: [
          makeTransaction({
            date: "2027-01-01",
            amount: 1500,
          }),
        ],
      }),
    );
    expect(figures.investmentBalance).toBe(0);
  });
});

describe("calculateLedgerMonthFigures — monthly investment target", () => {
  it("counts only the month's change in the investment portion", () => {
    const figures = calculateLedgerMonthFigures(
      makeInput({
        transactions: [
          makeTransaction({
            id: "a",
            date: "2026-11-10",
            amount: 1700,
          }),
          makeTransaction({
            id: "b",
            type: BudgetLedgerTransactionType.Expense,
            amount: 1250,
          }),
        ],
      }),
    );
    expect(figures.monthlyInvestmentTarget).toBe(-250);
  });

  it("counts a transaction on the month's first day as in the month", () => {
    const figures = calculateLedgerMonthFigures(
      makeInput({
        transactions: [makeTransaction({ date: DECEMBER.start, amount: 1400 })],
      }),
    );
    expect(figures.monthlyInvestmentTarget).toBe(400);
  });

  it("treats a ledger with no cash cap as all cash", () => {
    const figures = calculateLedgerMonthFigures(
      makeInput({
        ledger: { id: "ledger-1", name: "Emergency" },
        transactions: [makeTransaction({ amount: 5000 })],
      }),
    );
    expect(figures.monthlyInvestmentTarget).toBe(0);
  });
});

describe("calculateLedgerMonthFigures — month boundaries", () => {
  function decemberTarget(
    type: BudgetLedgerTransactionType,
    date: string,
  ): number {
    // Opening balance fills cash and invests 500, so an expense of 1500
    // draws 500 from the investment portion.
    return calculateLedgerMonthFigures(
      makeInput({
        transactions: [
          makeTransaction({
            id: "opening",
            date: "2026-10-01",
            amount: 1500,
          }),
          makeTransaction({ id: "tx", type, date, amount: 1500 }),
        ],
      }),
    ).monthlyInvestmentTarget;
  }

  it.each([
    ["deposit", BudgetLedgerTransactionType.Deposit, "2026-12-01", 1500],
    ["expense", BudgetLedgerTransactionType.Expense, "2026-12-01", -500],
    ["deposit", BudgetLedgerTransactionType.Deposit, "2026-12-31", 1500],
    ["expense", BudgetLedgerTransactionType.Expense, "2026-12-31", -500],
  ] as const)(
    "counts a %s dated %s in the month",
    (_label, type, date, expected) => {
      expect(decemberTarget(type, date)).toBe(expected);
    },
  );

  it.each(["2026-11-30", "2027-01-01"])(
    "leaves out an expense dated %s",
    (date) => {
      expect(decemberTarget(BudgetLedgerTransactionType.Expense, date)).toBe(0);
    },
  );
});

describe("calculateLedgerMonthFigures — overspent ledgers", () => {
  // $100 cash and $50 invested before December; $200 spent, then $250
  // deposited in December (issue #715's worked example).
  const transactions = [
    makeTransaction({ amount: 150, date: "2026-11-10" }),
    makeTransaction({
      id: "tx-2",
      amount: 200,
      date: "2026-12-05",
      type: BudgetLedgerTransactionType.Expense,
    }),
    makeTransaction({
      id: "tx-3",
      amount: 250,
      date: "2026-12-20",
    }),
  ];
  const ledger = { id: "ledger-1", name: "Primary", cashCap: 100 };

  it("ends the month with cash repaid and filled to the cap", () => {
    const figures = calculateLedgerMonthFigures(
      makeInput({ ledger, transactions }),
    );
    expect(figures.cashBalance).toBe(100);
  });

  it("counts only the investment movement in the month's target", () => {
    // $50 sold to cover the expense, then $100 bought from the deposit.
    const figures = calculateLedgerMonthFigures(
      makeInput({ ledger, transactions }),
    );
    expect(figures.monthlyInvestmentTarget).toBe(50);
  });

  it("carries an overspent month-end cash balance", () => {
    const figures = calculateLedgerMonthFigures(
      makeInput({ ledger, transactions: transactions.slice(0, 2) }),
    );
    expect(figures.cashBalance).toBe(-50);
  });
});

describe("calculateLedgerMonthFigures — a cash cap change applies going forward", () => {
  // $300 on Dec 5 and $300 on Dec 20 under a $200 cap, raised to $1,000 on
  // Jan 1.
  const ledger = {
    cashCap: 1000,
    id: "ledger-1",
    name: "Primary",
    priorSettings: { "2027-01-01": { cashCap: 200 } },
  };
  const transactions = [
    makeTransaction({ amount: 300 }),
    makeTransaction({ amount: 300, date: "2026-12-20", id: "tx-2" }),
  ];

  it("settles the month with the cap in force on each day", () => {
    const figures = calculateLedgerMonthFigures(
      makeInput({ ledger, transactions }),
    );
    expect(figures.monthlyInvestmentTarget).toBe(400);
  });

  it("reports the cap in force at the month's end", () => {
    const figures = calculateLedgerMonthFigures(
      makeInput({ ledger, transactions }),
    );
    expect(figures.cashCap).toBe(200);
  });
});
