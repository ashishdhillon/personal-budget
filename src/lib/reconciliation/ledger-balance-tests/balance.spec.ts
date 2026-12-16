import { describe, expect, it } from "vitest";

import { calendarDayOf } from "@/lib/calendar-day";
import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  calculateLedgerBalance,
  overspentAmount,
} from "@/lib/reconciliation/ledger-balance";

function makeDeposit(amount: number, daysAgo = 0): BudgetLedgerTransaction {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return {
    id: `deposit-${String(amount)}-${String(daysAgo)}`,
    ledgerId: "ledger-1",
    type: BudgetLedgerTransactionType.Deposit,
    date: calendarDayOf(date),
    amount,
    description: "deposit",
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
  };
}

function makeExpense(amount: number, daysAgo = 0): BudgetLedgerTransaction {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return {
    id: `expense-${String(amount)}-${String(daysAgo)}`,
    ledgerId: "ledger-1",
    type: BudgetLedgerTransactionType.Expense,
    date: calendarDayOf(date),
    amount,
    description: "expense",
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
  };
}

describe("calculateLedgerBalance — no transactions", () => {
  it("returns zero balances when there are no transactions", () => {
    const result = calculateLedgerBalance({
      ledger: { cashCap: 1000 },
      transactions: [],
    });
    expect(result.cashBalance).toBe(0);
    expect(result.investmentBalance).toBe(0);
  });
});

describe("calculateLedgerBalance — deposits only", () => {
  it("accumulates deposits into cash when total is below the cap", () => {
    const result = calculateLedgerBalance({
      ledger: { cashCap: 1000 },
      transactions: [makeDeposit(300), makeDeposit(200)],
    });
    expect(result.cashBalance).toBe(500);
    expect(result.investmentBalance).toBe(0);
  });

  it("fills cash to the cap and overflows the remainder into investment", () => {
    const result = calculateLedgerBalance({
      ledger: { cashCap: 1000 },
      transactions: [makeDeposit(800), makeDeposit(400)],
    });
    expect(result.cashBalance).toBe(1000);
    expect(result.investmentBalance).toBe(200);
  });

  it("accumulates all deposits into cash when there is no cash cap", () => {
    const result = calculateLedgerBalance({
      ledger: { cashCap: undefined },
      transactions: [makeDeposit(500), makeDeposit(300)],
    });
    expect(result.cashBalance).toBe(800);
    expect(result.investmentBalance).toBe(0);
  });
});

describe("calculateLedgerBalance — expenses only", () => {
  it("overspends cash when expenses are applied to a zero balance", () => {
    const result = calculateLedgerBalance({
      ledger: { cashCap: 1000 },
      transactions: [makeExpense(200)],
    });
    expect(result).toEqual({ cashBalance: -200, investmentBalance: 0 });
  });
});

describe("calculateLedgerBalance — optional starting balances", () => {
  it("starts from the provided startingCashBalance instead of zero", () => {
    const result = calculateLedgerBalance({
      ledger: { cashCap: 1000 },
      startingCashBalance: 400,
      transactions: [],
    });
    expect(result.cashBalance).toBe(400);
    expect(result.investmentBalance).toBe(0);
  });

  it("starts from the provided startingInvestmentBalance instead of zero", () => {
    const result = calculateLedgerBalance({
      ledger: { cashCap: 1000 },
      startingInvestmentBalance: 250,
      transactions: [],
    });
    expect(result.cashBalance).toBe(0);
    expect(result.investmentBalance).toBe(250);
  });

  it("applies transactions on top of both starting balances", () => {
    // Cash already 800 of 1000 cap; deposit 400 fills 200 to cash and 200 to investment.
    // Starting investment 100 + 200 overflow = 300.
    const result = calculateLedgerBalance({
      ledger: { cashCap: 1000 },
      startingCashBalance: 800,
      startingInvestmentBalance: 100,
      transactions: [makeDeposit(400)],
    });
    expect(result.cashBalance).toBe(1000);
    expect(result.investmentBalance).toBe(300);
  });

  it("deducts an expense from the starting cash balance", () => {
    // Starting cash 500; expense 200; no investment draw needed.
    const result = calculateLedgerBalance({
      ledger: { cashCap: 1000 },
      startingCashBalance: 500,
      startingInvestmentBalance: 300,
      transactions: [makeExpense(200)],
    });
    expect(result.cashBalance).toBe(300);
    expect(result.investmentBalance).toBe(300);
  });
});

describe("calculateLedgerBalance — mixed transactions", () => {
  it("deducts expenses from cash before investment", () => {
    const result = calculateLedgerBalance({
      ledger: { cashCap: 1000 },
      transactions: [makeDeposit(1500, 3), makeExpense(300, 2)],
    });
    expect(result.cashBalance).toBe(700);
    expect(result.investmentBalance).toBe(500);
  });

  it("draws from investment when an expense exceeds the cash balance", () => {
    const result = calculateLedgerBalance({
      ledger: { cashCap: 1000 },
      transactions: [makeDeposit(1500, 3), makeExpense(1200, 2)],
    });
    expect(result.cashBalance).toBe(0);
    expect(result.investmentBalance).toBe(300);
  });

  it("processes transactions in chronological order", () => {
    // Deposit 500 on day 2 (older), deposit 800 on day 1 (newer)
    // With cap 1000: first 500 fills cash, then 500 of 800 fills cash to cap,
    // remaining 300 goes to investment.
    const result = calculateLedgerBalance({
      ledger: { cashCap: 1000 },
      transactions: [makeDeposit(800, 1), makeDeposit(500, 2)],
    });
    expect(result.cashBalance).toBe(1000);
    expect(result.investmentBalance).toBe(300);
  });
});

describe("calculateLedgerBalance — timezones", () => {
  // From #659: at UTC-5, a $50 expense on Dec 1 and a $100 deposit on Dec 2
  // used to replay in a different order in the browser than on the server.
  const transactions: BudgetLedgerTransaction[] = [
    {
      id: "-Na",
      ledgerId: "ledger-1",
      type: BudgetLedgerTransactionType.Expense,
      date: "2026-12-01",
      amount: 50,
      description: "expense",
      createdAt: new Date("2026-01-01T12:00:00.000Z"),
      order: "V",
    },
    {
      id: "-Nb",
      ledgerId: "ledger-1",
      type: BudgetLedgerTransactionType.Deposit,
      date: "2026-12-02",
      amount: 100,
      description: "deposit",
      createdAt: new Date("2026-01-01T12:00:00.000Z"),
      order: "V",
    },
  ];

  function balanceIn(timeZone: string) {
    const originalTZ = process.env["TZ"];
    process.env["TZ"] = timeZone;
    try {
      return calculateLedgerBalance({ ledger: { cashCap: 50 }, transactions });
    } finally {
      if (originalTZ === undefined) delete process.env["TZ"];
      else process.env["TZ"] = originalTZ;
    }
  }

  it("replays the Dec 1 expense before the Dec 2 deposit in a timezone behind UTC", () => {
    // The expense overspends an empty ledger to -$50; the deposit repays it
    // and fills cash to the $50 cap. Deposit first would invest $50 above the
    // cap and the expense would then empty the cash.
    expect(balanceIn("America/New_York")).toEqual({
      cashBalance: 50,
      investmentBalance: 0,
    });
  });
});

// The worked examples from issue #715.
describe("calculateLedgerBalance — overspent ledgers", () => {
  it("spending $25 from an empty ledger leaves -$25 cash", () => {
    const result = calculateLedgerBalance({
      ledger: { cashCap: undefined },
      transactions: [makeExpense(25, 1)],
    });
    expect(result).toEqual({ cashBalance: -25, investmentBalance: 0 });
  });

  it("a $100 deposit the next day repays the $25 first", () => {
    const result = calculateLedgerBalance({
      ledger: { cashCap: undefined },
      transactions: [makeExpense(25, 1), makeDeposit(100, 0)],
    });
    expect(result).toEqual({ cashBalance: 75, investmentBalance: 0 });
  });

  it("spending $200 from $100 cash and $50 invested leaves -$50 cash", () => {
    const result = calculateLedgerBalance({
      ledger: { cashCap: 100 },
      transactions: [makeDeposit(150, 2), makeExpense(200, 1)],
    });
    expect(result).toEqual({ cashBalance: -50, investmentBalance: 0 });
  });

  it("a $250 deposit then repays, fills the cap and invests the rest", () => {
    const result = calculateLedgerBalance({
      ledger: { cashCap: 100 },
      transactions: [
        makeDeposit(150, 2),
        makeExpense(200, 1),
        makeDeposit(250, 0),
      ],
    });
    expect(result).toEqual({ cashBalance: 100, investmentBalance: 100 });
  });

  it("keeps the total equal to deposits minus expenses", () => {
    const result = calculateLedgerBalance({
      ledger: { cashCap: 100 },
      transactions: [
        makeExpense(30, 4),
        makeDeposit(150, 3),
        makeExpense(400, 2),
        makeExpense(20, 1),
      ],
    });
    expect(result.cashBalance + result.investmentBalance).toBe(-300);
  });
});

describe("calculateLedgerBalance — float dust", () => {
  it("leaves exactly zero cash after spending exactly what was deposited", () => {
    const result = calculateLedgerBalance({
      ledger: { cashCap: undefined },
      transactions: [
        makeDeposit(10.1, 3),
        makeDeposit(20.2, 2),
        makeExpense(30.3, 1),
      ],
    });
    expect(Object.is(result.cashBalance, 0)).toBe(true);
  });
});

describe("overspentAmount", () => {
  it("is how far cash is below zero", () => {
    expect(overspentAmount(-42.5)).toBe(42.5);
  });

  it("is zero when cash is not negative", () => {
    expect(overspentAmount(10)).toBe(0);
  });

  it("is zero when cash is below zero only by float dust", () => {
    expect(overspentAmount(-3.552713678800501e-15)).toBe(0);
  });
});
