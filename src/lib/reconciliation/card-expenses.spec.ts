import { describe, expect, it } from "vitest";

import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";
import {
  cardExpenses,
  cardTotalBalance,
  isCardTotalAssumed,
  missingCardIds,
  splitCardBalances,
} from "@/lib/reconciliation/card-expenses";

describe("splitCardBalances", () => {
  it.each([
    ["charges since the statement", 500, 700, 500, 200],
    ["a partly paid statement", 500, 120, 120, 0],
    ["a paid statement", 500, 0, 0, 0],
    ["no statement yet", 0, 80, 0, 80],
    ["a card in credit", 0, -40, 0, 0],
    ["a statement in credit", -40, 60, 0, 60],
  ])(
    "splits %s",
    (_name, statementBalance, totalBalance, statement, pending) => {
      expect(splitCardBalances({ statementBalance, totalBalance })).toEqual({
        pending,
        statement,
      });
    },
  );
});

describe("missingCardIds", () => {
  const cards = [{ id: "rewards", name: "Rewards Card" }];

  it.each([
    ["neither balance", undefined, ["rewards"]],
    ["only the statement", { statementBalance: 5 }, []],
    ["only the total", { totalBalance: 5 }, ["rewards"]],
    ["both balances, even zero", { statementBalance: 0, totalBalance: 0 }, []],
  ])("with %s entered", (_name, balances, expected) => {
    expect(missingCardIds(cards, { rewards: balances })).toEqual(expected);
  });
});

describe("cardTotalBalance", () => {
  it.each([
    ["an entered total", { statementBalance: 500, totalBalance: 120 }, 120],
    ["a blank total, as the statement", { statementBalance: 500 }, 500],
    ["neither balance, as blank", {}, undefined],
  ])("reads %s", (_name, balances, expected) => {
    expect(cardTotalBalance(balances)).toBe(expected);
  });
});

describe("isCardTotalAssumed", () => {
  it.each([
    ["a blank total after a statement", { statementBalance: 500 }, true],
    ["an entered total", { statementBalance: 500, totalBalance: 0 }, false],
    ["neither balance", {}, false],
  ])("is %s", (_name, balances, expected) => {
    expect(isCardTotalAssumed(balances)).toBe(expected);
  });
});

describe("cardExpenses", () => {
  it("counts a blank total as the statement, so nothing is pending", () => {
    const expenses = cardExpenses([{ id: "rewards", name: "Rewards Card" }], {
      rewards: { statementBalance: 500 },
    });
    expect(
      expenses.map(({ type, typicalAmount }) => [type, typicalAmount]),
    ).toEqual([
      [ReconciliationExpenseType.StatementBalance, 500],
      [ReconciliationExpenseType.RunningBalance, 0],
    ]);
  });

  it("counts the statement as Short-term and the rest as Reserve", () => {
    const expenses = cardExpenses([{ id: "rewards", name: "Rewards Card" }], {
      rewards: { statementBalance: 500, totalBalance: 700 },
    });
    expect(
      expenses.map(({ type, typicalAmount }) => [type, typicalAmount]),
    ).toEqual([
      [ReconciliationExpenseType.StatementBalance, 500],
      [ReconciliationExpenseType.RunningBalance, 200],
    ]);
  });
});
