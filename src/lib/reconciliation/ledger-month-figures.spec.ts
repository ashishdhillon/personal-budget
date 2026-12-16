import { describe, expect, it } from "vitest";

import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  calculateLedgerMonthFigures,
  type LedgerMonthFiguresInput,
  monthBounds,
  transactionCalendarDay,
} from "@/lib/reconciliation/ledger-month-figures";

const DECEMBER = {
  start: new Date("2026-12-01T00:00:00.000Z"),
  end: new Date("2027-01-01T00:00:00.000Z"),
};

function makeTransaction(
  overrides: Partial<BudgetLedgerTransaction> = {},
): BudgetLedgerTransaction {
  return {
    id: "tx-1",
    ledgerId: "ledger-1",
    type: BudgetLedgerTransactionType.Deposit,
    date: new Date("2026-12-05T00:00:00.000Z"),
    amount: 100,
    description: "deposit",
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
  it("returns the UTC start of the month", () => {
    expect(monthBounds("2026-12")?.start.toISOString()).toBe(
      "2026-12-01T00:00:00.000Z",
    );
  });

  it("returns the UTC start of the next month as the end", () => {
    expect(monthBounds("2026-12")?.end.toISOString()).toBe(
      "2027-01-01T00:00:00.000Z",
    );
  });

  it("keeps a year before 100 instead of mapping it to the 1900s", () => {
    expect(monthBounds("0026-12")?.start.getUTCFullYear()).toBe(26);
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
            date: new Date("2026-11-10T00:00:00.000Z"),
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
        date: new Date("2026-11-30T07:00:00.000Z"),
        amount: 1300,
      }),
      makeTransaction({
        id: "b",
        type: BudgetLedgerTransactionType.Expense,
        date: new Date("2026-12-01T07:00:00.000Z"),
        amount: 1450,
      }),
      makeTransaction({
        id: "c",
        date: new Date("2026-12-31T00:00:00.000Z"),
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
            date: new Date("2027-01-01T00:00:00.000Z"),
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
            date: new Date("2026-11-10T00:00:00.000Z"),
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

  it("counts a transaction at the first instant of the month as in the month", () => {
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

describe("transactionCalendarDay", () => {
  it.each([
    ["a deposit stored at UTC midnight", "2026-12-01T00:00:00.000Z"],
    ["an expense entered at UTC-7", "2026-12-01T07:00:00.000Z"],
    ["an expense entered at UTC-11", "2026-12-01T11:00:00.000Z"],
    ["an expense entered at UTC+2", "2026-11-30T22:00:00.000Z"],
    ["an expense entered at UTC+9", "2026-11-30T15:00:00.000Z"],
    ["an expense entered at UTC+12", "2026-11-30T12:00:00.000Z"],
  ])("recovers the picked day for %s", (_label, stored) => {
    expect(transactionCalendarDay(new Date(stored)).toISOString()).toBe(
      "2026-12-01T00:00:00.000Z",
    );
  });
});

describe("calculateLedgerMonthFigures — month boundaries", () => {
  const firstOfMonth = [
    [
      "deposit at UTC midnight",
      BudgetLedgerTransactionType.Deposit,
      "2026-12-01T00:00:00.000Z",
      1500,
    ],
    [
      "expense at UTC-7 local midnight",
      BudgetLedgerTransactionType.Expense,
      "2026-12-01T07:00:00.000Z",
      -500,
    ],
    [
      "expense at UTC+2 local midnight",
      BudgetLedgerTransactionType.Expense,
      "2026-11-30T22:00:00.000Z",
      -500,
    ],
  ] as const;
  const lastOfMonth = [
    [
      "deposit at UTC midnight",
      BudgetLedgerTransactionType.Deposit,
      "2026-12-31T00:00:00.000Z",
      1500,
    ],
    [
      "expense at UTC-7 local midnight",
      BudgetLedgerTransactionType.Expense,
      "2026-12-31T07:00:00.000Z",
      -500,
    ],
    [
      "expense at UTC+2 local midnight",
      BudgetLedgerTransactionType.Expense,
      "2026-12-30T22:00:00.000Z",
      -500,
    ],
  ] as const;

  function decemberTarget(
    type: BudgetLedgerTransactionType,
    stored: string,
  ): number {
    // Opening balance fills cash and invests 500, so an expense of 1500
    // draws 500 from the investment portion.
    return calculateLedgerMonthFigures(
      makeInput({
        transactions: [
          makeTransaction({
            id: "opening",
            date: new Date("2026-10-01T00:00:00.000Z"),
            amount: 1500,
          }),
          makeTransaction({
            id: "tx",
            type,
            date: new Date(stored),
            amount: 1500,
          }),
        ],
      }),
    ).monthlyInvestmentTarget;
  }

  it.each([...firstOfMonth, ...lastOfMonth])(
    "counts a %s on the boundary day in the month",
    (_label, type, stored, expected) => {
      expect(decemberTarget(type, stored)).toBe(expected);
    },
  );

  it("leaves out an expense picked for the next month's first day at UTC+2", () => {
    expect(
      decemberTarget(
        BudgetLedgerTransactionType.Expense,
        "2026-12-31T22:00:00.000Z",
      ),
    ).toBe(0);
  });
});

describe("calculateLedgerMonthFigures — overspent ledgers", () => {
  // $100 cash and $50 invested before December; $200 spent, then $250
  // deposited in December (issue #715's worked example).
  const transactions = [
    makeTransaction({ amount: 150, date: new Date("2026-11-10T00:00:00Z") }),
    makeTransaction({
      id: "tx-2",
      amount: 200,
      date: new Date("2026-12-05T00:00:00Z"),
      type: BudgetLedgerTransactionType.Expense,
    }),
    makeTransaction({
      id: "tx-3",
      amount: 250,
      date: new Date("2026-12-20T00:00:00Z"),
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
