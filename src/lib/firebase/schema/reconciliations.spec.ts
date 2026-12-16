import { describe, expect, it } from "vitest";

import { firebaseToReconciliation } from "@/lib/firebase/schema/reconciliations";

const stored = {
  accountBalances: { "account-a": 1500 },
  alreadyInvestedThisMonth: 130,
  cardBalances: { "card-a": { totalBalance: 730 } },
  expenseAmounts: { "expense-a": 240 },
  holdingBalances: { "holding-a": 6650 },
  updatedAt: "2026-11-30T18:00:00.000Z",
};

describe("firebaseToReconciliation", () => {
  it("reads the stored inputs", () => {
    expect(firebaseToReconciliation("2026-11", stored)).toEqual({
      accountBalances: { "account-a": 1500 },
      alreadyInvestedThisMonth: 130,
      cardBalances: { "card-a": { totalBalance: 730 } },
      expenseAmounts: { "expense-a": 240 },
      holdingBalances: { "holding-a": 6650 },
      month: "2026-11",
      updatedAt: new Date("2026-11-30T18:00:00.000Z"),
    });
  });

  it("sets the month from the record's key", () => {
    expect(firebaseToReconciliation("2025-04", stored).month).toBe("2025-04");
  });

  it("reads a month with one input entered", () => {
    expect(
      firebaseToReconciliation("2026-11", {
        accountBalances: { "account-a": 1500 },
        updatedAt: "2026-11-30T18:00:00.000Z",
      }),
    ).toEqual({
      accountBalances: { "account-a": 1500 },
      cardBalances: {},
      expenseAmounts: {},
      holdingBalances: {},
      month: "2026-11",
      updatedAt: new Date("2026-11-30T18:00:00.000Z"),
    });
  });

  it("drops what an explicitly saved month also stored", () => {
    const parsed = firebaseToReconciliation("2026-11", {
      ...stored,
      result: { recommendedInvestment: 320 },
      savedAt: "2026-11-30T18:00:00.000Z",
    });
    expect(Object.keys(parsed)).not.toContain("result");
  });

  it("refuses a balance that isn't a number", () => {
    expect(() =>
      firebaseToReconciliation("2026-11", {
        accountBalances: { "account-a": "1500" },
      }),
    ).toThrow();
  });
});
