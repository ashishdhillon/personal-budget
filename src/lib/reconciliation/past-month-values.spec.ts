import { describe, expect, it } from "vitest";

import {
  makeClosedMonth,
  makeReconciliation,
} from "@/lib/reconciliation/fixtures";
import { pastMonthValues } from "@/lib/reconciliation/past-month-values";

const open = makeReconciliation({
  cardBalances: {
    blank: { totalBalance: 90 },
    rewards: { statementBalance: 410, totalBalance: 520 },
  },
  expenseAmounts: { electric: 118 },
});

describe("pastMonthValues", () => {
  it("has nothing without a stored month", () => {
    expect(pastMonthValues(null)).toEqual({
      expenseAmounts: {},
      statementBalances: {},
    });
  });

  it("reads an open month's entered bill amounts", () => {
    expect(pastMonthValues(open).expenseAmounts).toEqual({ electric: 118 });
  });

  it("reads an open month's entered statement balances", () => {
    expect(pastMonthValues(open).statementBalances).toEqual({ rewards: 410 });
  });

  const closedMonth = makeReconciliation({
    cardBalances: { rewards: { statementBalance: 1 } },
    closed: makeClosedMonth({
      cards: [{ id: "rewards", name: "Rewards Card", statementBalance: 365 }],
      expenses: [
        { amount: 1712, estimated: false, id: "rent", name: "Rent" },
        { amount: 88, estimated: true, id: "water", name: "Water" },
      ],
    }),
    expenseAmounts: { rent: 1 },
  });

  it("reads a closed month's bills from its snapshot", () => {
    expect(pastMonthValues(closedMonth).expenseAmounts).toHaveProperty(
      "rent",
      1712,
    );
  });

  it("leaves out a closed month's estimated bills", () => {
    expect(pastMonthValues(closedMonth).expenseAmounts).not.toHaveProperty(
      "water",
    );
  });

  it("reads a closed month's statement balances from its snapshot", () => {
    expect(pastMonthValues(closedMonth).statementBalances).toEqual({
      rewards: 365,
    });
  });

  it("reads a month whose snapshot can't be read from its stored inputs", () => {
    const unreadable = makeReconciliation({
      closedUnreadable: true,
      expenseAmounts: { electric: 141 },
    });
    expect(pastMonthValues(unreadable).expenseAmounts).toEqual({
      electric: 141,
    });
  });
});
