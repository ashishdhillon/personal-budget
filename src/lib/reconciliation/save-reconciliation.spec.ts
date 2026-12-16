import { describe, expect, it } from "vitest";

import {
  makeReconciliation,
  makeReconciliationResult,
  makeSaveReconciliationInput,
} from "@/lib/reconciliation/fixtures";
import {
  entriesMatchSaved,
  hasEntries,
  type ReconciliationEntryValues,
  sameResult,
  saveReconciliationSchema,
  toSaveReconciliationInput,
} from "@/lib/reconciliation/save-reconciliation";

function makeEntries(
  overrides: Partial<ReconciliationEntryValues> = {},
): ReconciliationEntryValues {
  return {
    accountBalances: { "account-a": 1500 },
    alreadyInvestedThisMonth: 130,
    cardBalances: {
      "card-a": { statementBalance: 480, totalBalance: 730 },
    },
    expenseAmounts: { "expense-a": 240 },
    holdingBalances: { "holding-a": 6650 },
    ...overrides,
  };
}

describe("saveReconciliationSchema", () => {
  it("accepts a save from before cards existed", () => {
    const older = { ...makeSaveReconciliationInput(), cardBalances: undefined };
    expect(saveReconciliationSchema.parse(older).cardBalances).toEqual({});
  });
});

describe("toSaveReconciliationInput", () => {
  it("leaves out blank values", () => {
    const input = toSaveReconciliationInput(
      makeEntries({
        accountBalances: { "account-a": 700, "account-b": undefined },
      }),
      undefined,
    );
    expect(input.accountBalances).toEqual({ "account-a": 700 });
  });

  it("leaves out blank card balances", () => {
    const input = toSaveReconciliationInput(
      makeEntries({
        cardBalances: {
          "card-a": { statementBalance: undefined, totalBalance: 90 },
          "card-b": { statementBalance: undefined, totalBalance: undefined },
        },
      }),
      undefined,
    );
    expect(input.cardBalances).toEqual({ "card-a": { totalBalance: 90 } });
  });

  it("includes the result when there is one", () => {
    const result = makeReconciliationResult({ recommendedInvestment: 75 });
    expect(toSaveReconciliationInput(makeEntries(), result).result).toEqual(
      result,
    );
  });

  it("leaves the result out when the entries are incomplete", () => {
    expect(
      "result" in toSaveReconciliationInput(makeEntries(), undefined),
    ).toBe(false);
  });
});

describe("entriesMatchSaved", () => {
  it("matches the entries the month was saved with", () => {
    expect(entriesMatchSaved(makeEntries(), makeReconciliation())).toBe(true);
  });

  it("ignores blank values", () => {
    expect(
      entriesMatchSaved(
        makeEntries({
          holdingBalances: { "holding-a": 6650, "holding-b": undefined },
        }),
        makeReconciliation(),
      ),
    ).toBe(true);
  });

  it("detects a changed amount", () => {
    expect(
      entriesMatchSaved(
        makeEntries({ expenseAmounts: { "expense-a": 260 } }),
        makeReconciliation(),
      ),
    ).toBe(false);
  });

  it("detects an added amount", () => {
    expect(
      entriesMatchSaved(
        makeEntries({ accountBalances: { "account-a": 1500, "account-b": 5 } }),
        makeReconciliation(),
      ),
    ).toBe(false);
  });

  it("detects a cleared amount", () => {
    expect(
      entriesMatchSaved(
        makeEntries({ holdingBalances: { "holding-a": undefined } }),
        makeReconciliation(),
      ),
    ).toBe(false);
  });

  it("detects a changed card balance", () => {
    expect(
      entriesMatchSaved(
        makeEntries({
          cardBalances: {
            "card-a": { statementBalance: 480, totalBalance: 731 },
          },
        }),
        makeReconciliation(),
      ),
    ).toBe(false);
  });

  it("ignores the order card balances were entered in", () => {
    expect(
      entriesMatchSaved(
        makeEntries({
          cardBalances: {
            "card-a": { totalBalance: 730, statementBalance: 480 },
          },
        }),
        makeReconciliation(),
      ),
    ).toBe(true);
  });

  it("detects a changed amount already invested", () => {
    expect(
      entriesMatchSaved(
        makeEntries({ alreadyInvestedThisMonth: 0 }),
        makeReconciliation(),
      ),
    ).toBe(false);
  });
});

describe("sameResult", () => {
  it("is false when a figure differs", () => {
    expect(
      sameResult(
        makeReconciliationResult({ recommendedInvestment: 999 }),
        makeReconciliationResult(),
      ),
    ).toBe(false);
  });

  it("is false when only one result exists", () => {
    expect(sameResult(makeReconciliationResult(), undefined)).toBe(false);
  });

  it("ignores a difference smaller than a cent", () => {
    expect(
      sameResult(
        makeReconciliationResult({ grossInvestmentTarget: 464.59 }),
        makeReconciliationResult({ grossInvestmentTarget: 464.59000000000003 }),
      ),
    ).toBe(true);
  });

  it("ignores a holding with nothing to buy", () => {
    expect(
      sameResult(
        makeReconciliationResult({
          holdingAllocations: [{ accountId: "gone", allocatedAmount: 0 }],
        }),
        makeReconciliationResult({ holdingAllocations: [] }),
      ),
    ).toBe(true);
  });

  it("ignores the order holdings are listed in", () => {
    const allocations = [
      { accountId: "holding-a", allocatedAmount: 200 },
      { accountId: "holding-b", allocatedAmount: 120 },
    ];
    expect(
      sameResult(
        makeReconciliationResult({
          holdingAllocations: [...allocations].reverse(),
        }),
        makeReconciliationResult({ holdingAllocations: allocations }),
      ),
    ).toBe(true);
  });
});

describe("hasEntries", () => {
  const blank: ReconciliationEntryValues = {
    accountBalances: { "account-a": undefined },
    alreadyInvestedThisMonth: 0,
    cardBalances: {},
    expenseAmounts: {},
    holdingBalances: {},
  };

  it("is false when nothing has been entered", () => {
    expect(hasEntries(blank)).toBe(false);
  });

  it("is true once a balance is entered", () => {
    expect(hasEntries({ ...blank, holdingBalances: { "holding-a": 0 } })).toBe(
      true,
    );
  });

  it("is true once a card balance is entered", () => {
    expect(
      hasEntries({ ...blank, cardBalances: { "card-a": { totalBalance: 0 } } }),
    ).toBe(true);
  });

  it("is true once an amount already invested is entered", () => {
    expect(hasEntries({ ...blank, alreadyInvestedThisMonth: 40 })).toBe(true);
  });
});
