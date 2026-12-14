import { describe, expect, it } from "vitest";

import { makeReconciliation, makeReconciliationResult } from "./fixtures";
import {
  entriesMatchSaved,
  hasEntries,
  type ReconciliationEntryValues,
  sameResult,
  toSaveReconciliationInput,
} from "./save-reconciliation";

function makeEntries(
  overrides: Partial<ReconciliationEntryValues> = {},
): ReconciliationEntryValues {
  return {
    accountBalances: { "account-a": 1500 },
    alreadyInvestedThisMonth: 130,
    expenseAmounts: { "expense-a": 240 },
    holdingBalances: { "holding-a": 6650 },
    ...overrides,
  };
}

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

  it("is true once an amount already invested is entered", () => {
    expect(hasEntries({ ...blank, alreadyInvestedThisMonth: 40 })).toBe(true);
  });
});
