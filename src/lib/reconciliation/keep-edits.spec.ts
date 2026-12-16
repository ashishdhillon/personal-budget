import { describe, expect, it } from "vitest";

import { makeReconciliation } from "@/lib/reconciliation/fixtures";
import {
  type EnteredValues,
  keepAmountEdits,
  keepEdits,
  type KeepEditsOptions,
  savedValues,
} from "@/lib/reconciliation/keep-edits";

describe("keepAmountEdits", () => {
  it.each([
    ["keeps an edited amount", { a: 3 }, { a: 1 }, { a: 2 }, { a: 3 }],
    ["takes a newer saved amount", { a: 1 }, { a: 1 }, { a: 2 }, { a: 2 }],
    ["adds an amount saved elsewhere", {}, {}, { a: 2 }, { a: 2 }],
    ["keeps an amount added here", { a: 3 }, {}, {}, { a: 3 }],
    [
      "keeps an amount cleared here",
      { a: undefined },
      { a: 1 },
      { a: 2 },
      { a: undefined },
    ],
    [
      "clears an amount cleared elsewhere",
      { a: 1 },
      { a: 1 },
      {},
      { a: undefined },
    ],
    [
      "keeps every amount when none is known to be unedited",
      { a: 3, b: undefined },
      undefined,
      { a: 2, b: 4, c: 5 },
      { a: 3, b: undefined, c: 5 },
    ],
  ])("%s", (_name, entries, startedFrom, saved, expected) => {
    expect(keepAmountEdits(entries, startedFrom, saved)).toEqual(expected);
  });
});

const opened = makeReconciliation({
  accountBalances: { edited: 10, other: 11 },
  alreadyInvestedThisMonth: 12,
  cardBalances: { rewards: { statementBalance: 13, totalBalance: 14 } },
  expenseAmounts: { edited: 15, other: 16 },
  holdingBalances: { edited: 17, other: 18 },
});
const newer = makeReconciliation({
  accountBalances: { edited: 20, other: 21 },
  alreadyInvestedThisMonth: 22,
  cardBalances: {
    travel: { totalBalance: 29 },
    rewards: { statementBalance: 23, totalBalance: 24 },
  },
  expenseAmounts: { edited: 25, other: 26 },
  holdingBalances: { edited: 27, other: 28 },
});

function keep(
  entered: Partial<EnteredValues>,
  overrides: Partial<KeepEditsOptions> = {},
) {
  return keepEdits({
    entered: { ...savedValues(opened), ...entered },
    saved: newer,
    startedFrom: opened,
    unconfirmedSave: undefined,
    ...overrides,
  });
}

describe("keepEdits", () => {
  it("keeps the edit in each group and takes every other newer value", () => {
    expect(
      keep({
        accountBalances: { edited: 30, other: 11 },
        cardBalances: { rewards: { statementBalance: 33, totalBalance: 14 } },
        expenseAmounts: { edited: 35, other: 16 },
        holdingBalances: { edited: 37, other: 18 },
      }),
    ).toEqual({
      accountBalances: { edited: 30, other: 21 },
      alreadyInvested: { amount: 22 },
      cardBalances: {
        travel: { totalBalance: 29 },
        rewards: { statementBalance: 33, totalBalance: 24 },
      },
      expenseAmounts: { edited: 35, other: 26 },
      holdingBalances: { edited: 37, other: 28 },
    });
  });

  it.each([
    ["edited", 32],
    ["cleared", undefined],
  ])("keeps an %s amount already invested", (_name, amount) => {
    expect(keep({ alreadyInvested: { amount } }).alreadyInvested).toEqual({
      amount,
    });
  });
});

describe("keepEdits — in a month never saved before", () => {
  it.each([
    ["keeps a 0", { amount: 0 }, 0],
    ["takes the newer amount for a blank", {}, 22],
  ])("%s already invested", (_name, alreadyInvested, expected) => {
    expect(
      keep({ alreadyInvested }, { startedFrom: undefined }).alreadyInvested,
    ).toEqual({ amount: expected });
  });
});

describe("keepEdits — after an unconfirmed save", () => {
  const unconfirmedSave = { fixedExpenseIds: ["rent"] };

  it("keeps every value entered, though none looks edited", () => {
    expect(keep({}, { unconfirmedSave })).toEqual({
      ...savedValues(opened),
      cardBalances: {
        ...opened.cardBalances,
        travel: { totalBalance: 29 },
      },
    });
  });

  it("takes the newer value where none was ever entered", () => {
    const blank = savedValues(undefined);
    expect(keep(blank, { startedFrom: undefined, unconfirmedSave })).toEqual(
      savedValues(newer),
    );
  });

  it("keeps values the user cleared", () => {
    expect(
      keep(
        {
          accountBalances: { edited: undefined },
          alreadyInvested: { amount: undefined },
        },
        { startedFrom: undefined, unconfirmedSave },
      ),
    ).toMatchObject({
      accountBalances: { edited: undefined },
      alreadyInvested: { amount: undefined },
    });
  });

  it.each([
    ["takes a fixed expense's newer amount", 1800, 1900],
    ["keeps one the user then entered", 1750, 1750],
  ])("%s", (_name, entered, expected) => {
    expect(
      keep(
        { expenseAmounts: { rent: entered } },
        {
          saved: { ...newer, expenseAmounts: { rent: 1900 } },
          startedFrom: { ...opened, expenseAmounts: { rent: 1800 } },
          unconfirmedSave,
        },
      ).expenseAmounts,
    ).toEqual({ rent: expected });
  });
});
