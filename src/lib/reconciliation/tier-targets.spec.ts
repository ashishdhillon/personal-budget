import { describe, expect, it } from "vitest";

import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";
import {
  calculateLongTermMinimum,
  calculateTierTargets,
} from "@/lib/reconciliation/tier-targets";

function makeAccount(
  id: string,
  tier: ReconciliationAccountTier,
  targetFloat?: number,
) {
  return { id, name: `Account ${id}`, tier, targetFloat };
}

function makeExpense(
  id: string,
  type: ReconciliationExpenseType,
  typicalAmount: number,
) {
  return { id, name: `Expense ${id}`, type, typicalAmount };
}

describe("calculateTierTargets — short-term target", () => {
  it("includes the targetFloat of all short-term accounts", () => {
    const result = calculateTierTargets({
      accounts: [
        makeAccount("a1", ReconciliationAccountTier.ShortTerm, 1000),
        makeAccount("a2", ReconciliationAccountTier.ShortTerm, 500),
      ],
      expenseAmounts: {},
      expenses: [],
      longTermMinimum: 0,
      totalCash: 10000,
    });
    expect(result.shortTerm).toBe(1500);
  });

  it("adds StatementBalance expense amounts to the short-term target", () => {
    const result = calculateTierTargets({
      accounts: [makeAccount("a1", ReconciliationAccountTier.ShortTerm, 0)],
      expenseAmounts: { e1: 120, e2: 80 },
      expenses: [
        makeExpense("e1", ReconciliationExpenseType.StatementBalance, 100),
        makeExpense("e2", ReconciliationExpenseType.StatementBalance, 90),
      ],
      longTermMinimum: 0,
      totalCash: 10000,
    });
    expect(result.shortTerm).toBe(200);
  });

  it("falls back to typicalAmount when expenseAmount is undefined for StatementBalance", () => {
    const result = calculateTierTargets({
      accounts: [],
      expenseAmounts: {},
      expenses: [
        makeExpense("e1", ReconciliationExpenseType.StatementBalance, 150),
      ],
      longTermMinimum: 0,
      totalCash: 10000,
    });
    expect(result.shortTerm).toBe(150);
  });

  it("does not include RunningBalance expenses in the short-term target", () => {
    const result = calculateTierTargets({
      accounts: [],
      expenseAmounts: { e1: 500 },
      expenses: [
        makeExpense("e1", ReconciliationExpenseType.RunningBalance, 500),
      ],
      longTermMinimum: 0,
      totalCash: 10000,
    });
    expect(result.shortTerm).toBe(0);
  });

  it("treats a missing targetFloat on a short-term account as zero", () => {
    const result = calculateTierTargets({
      accounts: [makeAccount("a1", ReconciliationAccountTier.ShortTerm)],
      expenseAmounts: {},
      expenses: [],
      longTermMinimum: 0,
      totalCash: 10000,
    });
    expect(result.shortTerm).toBe(0);
  });
});

describe("calculateTierTargets — reserve target", () => {
  it("includes the targetFloat of all reserve accounts", () => {
    const result = calculateTierTargets({
      accounts: [
        makeAccount("a1", ReconciliationAccountTier.Reserve, 3000),
        makeAccount("a2", ReconciliationAccountTier.Reserve, 2000),
      ],
      expenseAmounts: {},
      expenses: [],
      longTermMinimum: 0,
      totalCash: 10000,
    });
    expect(result.reserve).toBe(5000);
  });

  it("adds RunningBalance expense amounts to the reserve target", () => {
    const result = calculateTierTargets({
      accounts: [makeAccount("a1", ReconciliationAccountTier.Reserve, 0)],
      expenseAmounts: { e1: 800, e2: 400 },
      expenses: [
        makeExpense("e1", ReconciliationExpenseType.RunningBalance, 850),
        makeExpense("e2", ReconciliationExpenseType.RunningBalance, 420),
      ],
      longTermMinimum: 0,
      totalCash: 10000,
    });
    expect(result.reserve).toBe(1200);
  });

  it("falls back to typicalAmount when expenseAmount is undefined for RunningBalance", () => {
    const result = calculateTierTargets({
      accounts: [],
      expenseAmounts: {},
      expenses: [
        makeExpense("e1", ReconciliationExpenseType.RunningBalance, 600),
      ],
      longTermMinimum: 0,
      totalCash: 10000,
    });
    expect(result.reserve).toBe(600);
  });

  it("does not include StatementBalance expenses in the reserve target", () => {
    const result = calculateTierTargets({
      accounts: [],
      expenseAmounts: { e1: 120 },
      expenses: [
        makeExpense("e1", ReconciliationExpenseType.StatementBalance, 120),
      ],
      longTermMinimum: 0,
      totalCash: 10000,
    });
    expect(result.reserve).toBe(0);
  });
});

describe("calculateTierTargets — long-term target", () => {
  it("is totalCash minus short-term and reserve targets", () => {
    const result = calculateTierTargets({
      accounts: [
        makeAccount("a1", ReconciliationAccountTier.ShortTerm, 1000),
        makeAccount("a2", ReconciliationAccountTier.Reserve, 3000),
      ],
      expenseAmounts: {},
      expenses: [],
      longTermMinimum: 0,
      totalCash: 10000,
    });
    expect(result.longTerm).toBe(6000);
  });

  it("is the full totalCash when no short-term or reserve accounts or expenses exist", () => {
    const result = calculateTierTargets({
      accounts: [],
      expenseAmounts: {},
      expenses: [],
      longTermMinimum: 0,
      totalCash: 5000,
    });
    expect(result.longTerm).toBe(5000);
  });
});

describe("calculateTierTargets — not enough cash", () => {
  it.each([
    ["is zero when the other targets take all the cash", 0, 0],
    ["never goes below its minimum", 250, 250],
  ])("long-term %s", (_name, longTermMinimum, expected) => {
    const result = calculateTierTargets({
      accounts: [makeAccount("a1", ReconciliationAccountTier.ShortTerm, 2000)],
      expenseAmounts: {},
      expenses: [],
      longTermMinimum,
      totalCash: 1000,
    });
    expect(result.longTerm).toBe(expected);
  });
});

describe("calculateTierTargets — expenses that aren't set aside", () => {
  it("adds nothing to any target, even when an amount is entered", () => {
    const result = calculateTierTargets({
      accounts: [
        makeAccount("a1", ReconciliationAccountTier.ShortTerm, 1000),
        makeAccount("a2", ReconciliationAccountTier.Reserve, 2000),
      ],
      expenseAmounts: { e1: 300 },
      expenses: [
        makeExpense("e1", ReconciliationExpenseType.NotSetAside, 250),
        makeExpense("e2", ReconciliationExpenseType.NotSetAside, 75),
      ],
      longTermMinimum: 0,
      totalCash: 10000,
    });
    expect(result).toEqual({ longTerm: 7000, reserve: 2000, shortTerm: 1000 });
  });
});

describe("calculateLongTermMinimum", () => {
  it("adds long-term floats to the ledgers' cash, counting a missing one as zero", () => {
    expect(
      calculateLongTermMinimum(
        [
          makeAccount("a1", ReconciliationAccountTier.LongTerm, 700),
          makeAccount("a2", ReconciliationAccountTier.LongTerm),
          makeAccount("a3", ReconciliationAccountTier.Reserve, 3000),
        ],
        250,
      ),
    ).toBe(950);
  });
});
