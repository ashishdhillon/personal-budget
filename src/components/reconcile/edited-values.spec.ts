import { describe, expect, it } from "vitest";

import { editedValues } from "@/components/reconcile/edited-values";
import { RECONCILE_INVESTMENT_INPUTS_VIEW_COPY } from "@/components/reconcile/ReconcileInvestmentInputsView.copy";
import { RECONCILE_SAVED_ELSEWHERE_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileSavedElsewhereView.copy";
import {
  type ReconciliationExpense,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";
import { makeReconciliation } from "@/lib/reconciliation/fixtures";
import type { ReconciliationEntryValues } from "@/lib/reconciliation/save-reconciliation";

function makeExpense(
  overrides: Partial<ReconciliationExpense> = {},
): ReconciliationExpense {
  return {
    id: "electric",
    name: "Electric",
    type: ReconciliationExpenseType.StatementBalance,
    typicalAmount: 120,
    ...overrides,
  };
}

const opened = makeReconciliation({
  accountBalances: { checking: 10 },
  alreadyInvestedThisMonth: 11,
  cardBalances: { rewards: { statementBalance: 12, totalBalance: 13 } },
  expenseAmounts: { electric: 14 },
  holdingBalances: { fund: 15 },
});

function changesFor(
  entries: Partial<ReconciliationEntryValues>,
  saved = opened,
  expenses = [makeExpense()],
) {
  return editedValues({
    accounts: [{ id: "checking", name: "Checking" }],
    cards: [{ id: "rewards", name: "Rewards Card" }],
    entries: { ...opened, ...entries },
    expenses,
    holdings: [{ id: "fund", name: "Index fund" }],
    saved,
  }).map(({ entered, label, saved: savedAmount }) => [
    label,
    entered,
    savedAmount,
  ]);
}

// Every kind of entry has to be listed, or a difference would go unseen.
const CHANGED: Record<
  keyof ReconciliationEntryValues,
  [Partial<ReconciliationEntryValues>, unknown[][]]
> = {
  accountBalances: [
    { accountBalances: { checking: 50 } },
    [["Checking", 50, 10]],
  ],
  alreadyInvestedThisMonth: [
    { alreadyInvestedThisMonth: 55 },
    [[RECONCILE_INVESTMENT_INPUTS_VIEW_COPY.alreadyInvestedLabel, 55, 11]],
  ],
  cardBalances: [
    { cardBalances: { rewards: { statementBalance: 52, totalBalance: 53 } } },
    [
      [COPY.statementBalance("Rewards Card"), 52, 12],
      [COPY.totalBalance("Rewards Card"), 53, 13],
    ],
  ],
  expenseAmounts: [
    { expenseAmounts: { electric: 51 } },
    [["Electric", 51, 14]],
  ],
  holdingBalances: [
    { holdingBalances: { fund: 54 } },
    [["Index fund", 54, 15]],
  ],
};

describe("editedValues", () => {
  it.each(Object.entries(CHANGED))(
    "lists %s",
    (_group, [entries, expected]) => {
      expect(changesFor(entries)).toEqual(expected);
    },
  );

  it("lists a cleared value", () => {
    expect(changesFor({ accountBalances: {} })).toEqual([
      ["Checking", undefined, 10],
    ]);
  });

  it("leaves out values that are the same", () => {
    expect(changesFor({})).toEqual([]);
  });

  it.each([
    ["a fixed expense", { isFixed: true }],
    [
      "an expense that isn't set aside",
      { type: ReconciliationExpenseType.NotSetAside },
    ],
  ])("leaves out %s", (_name, overrides) => {
    expect(
      changesFor({ expenseAmounts: { electric: 51 } }, opened, [
        makeExpense(overrides),
      ]),
    ).toEqual([]);
  });
});
