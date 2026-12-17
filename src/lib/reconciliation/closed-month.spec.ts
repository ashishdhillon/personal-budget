import { describe, expect, it } from "vitest";

import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import {
  type ReconciliationExpense,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";
import {
  buildClosedMonth,
  type ClosedMonthSource,
} from "@/lib/reconciliation/closed-month";

const CLOSED_AT = new Date("2026-12-01T12:00:00.000Z");

const rent: ReconciliationExpense = {
  id: "rent",
  isFixed: true,
  name: "Rent",
  type: ReconciliationExpenseType.StatementBalance,
  typicalAmount: 1900,
};
const electric: ReconciliationExpense = {
  id: "electric",
  name: "Electric",
  type: ReconciliationExpenseType.StatementBalance,
  typicalAmount: 95,
};
const water: ReconciliationExpense = {
  ...electric,
  id: "water",
  name: "Water",
};
const streaming: ReconciliationExpense = {
  cardId: "card-a",
  id: "streaming",
  name: "Streaming",
  type: ReconciliationExpenseType.NotSetAside,
  typicalAmount: 15,
};

function makeSource(
  overrides: Partial<ClosedMonthSource> = {},
): ClosedMonthSource {
  return {
    accounts: [
      { id: "a1", name: "Checking", tier: ReconciliationAccountTier.ShortTerm },
    ],
    cards: [{ id: "card-a", name: "Rewards Card" }],
    entries: {
      accountBalances: { a1: 5000 },
      alreadyInvestedThisMonth: 130,
      cardBalances: { "card-a": { statementBalance: 480 } },
      expenseAmounts: { water: 60 },
      holdingBalances: {},
    },
    expenses: [rent, electric, water, streaming],
    holdings: [{ id: "h1", name: "Index Fund", targetPercent: 100 }],
    outcome: {
      completeness: { isComplete: true, missingAccountIds: [] },
      estimatedExpenseIds: ["electric"],
      holdingsNeeded: false,
      missingCardIds: ["card-a"],
      missingHoldingIds: ["h1"],
      result: undefined,
    },
    posture: Posture.Conservative,
    ...overrides,
  };
}

function expenseRow(id: string) {
  return buildClosedMonth(makeSource(), CLOSED_AT).expenses.find(
    (e) => e.id === id,
  );
}

describe("buildClosedMonth", () => {
  it("keeps a fixed bill at its own amount", () => {
    expect(expenseRow("rent")).toEqual({
      amount: 1900,
      estimated: false,
      id: "rent",
      name: "Rent",
    });
  });

  it("keeps a bill never entered at its expected amount, estimated", () => {
    expect(expenseRow("electric")).toEqual({
      amount: 95,
      estimated: true,
      id: "electric",
      name: "Electric",
    });
  });

  it("keeps an entered bill at the amount entered", () => {
    expect(expenseRow("water")?.amount).toBe(60);
  });

  it("leaves out a bill that counts toward no target", () => {
    expect(expenseRow("streaming")).toBeUndefined();
  });

  it("keeps only the cash accounts", () => {
    const closed = buildClosedMonth(
      makeSource({
        accounts: [
          {
            id: "a1",
            name: "Checking",
            tier: ReconciliationAccountTier.ShortTerm,
          },
          {
            id: "a2",
            name: "Brokerage",
            tier: ReconciliationAccountTier.Investment,
          },
        ],
      }),
      CLOSED_AT,
    );
    expect(closed.accounts).toEqual([
      { balance: 5000, id: "a1", name: "Checking" },
    ]);
  });

  it("keeps each card's balances with its name", () => {
    expect(buildClosedMonth(makeSource(), CLOSED_AT).cards).toEqual([
      { id: "card-a", name: "Rewards Card", statementBalance: 480 },
    ]);
  });

  it("keeps a holding not entered without a balance", () => {
    expect(buildClosedMonth(makeSource(), CLOSED_AT).holdings).toEqual([
      { balance: undefined, id: "h1", name: "Index Fund" },
    ]);
  });

  it("keeps the posture the outcome was worked out under", () => {
    expect(buildClosedMonth(makeSource(), CLOSED_AT).posture).toBe(
      Posture.Conservative,
    );
  });

  it("records when it closed", () => {
    expect(buildClosedMonth(makeSource(), CLOSED_AT).closedAt).toBe(CLOSED_AT);
  });
});
