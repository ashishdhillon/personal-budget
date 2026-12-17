import { describe, expect, it } from "vitest";

import {
  patchPaths,
  reconciliationPatchSchema,
} from "@/lib/reconciliation/reconciliation-patch";

describe("reconciliationPatchSchema", () => {
  it("accepts a single field", () => {
    expect(
      reconciliationPatchSchema.safeParse({ accountBalances: { a1: 1500 } })
        .success,
    ).toBe(true);
  });

  it("accepts null to clear a field", () => {
    expect(
      reconciliationPatchSchema.safeParse({
        cardBalances: { c1: { totalBalance: null } },
      }).success,
    ).toBe(true);
  });

  it("refuses an id that isn't a single RTDB key", () => {
    expect(
      reconciliationPatchSchema.safeParse({ holdingBalances: { "a/b": 1 } })
        .success,
    ).toBe(false);
  });

  it("refuses a field it doesn't know", () => {
    expect(
      reconciliationPatchSchema.safeParse({ result: { amount: 1 } }).success,
    ).toBe(false);
  });

  it("refuses a negative amount already invested", () => {
    expect(
      reconciliationPatchSchema.safeParse({ alreadyInvestedThisMonth: -5 })
        .success,
    ).toBe(false);
  });

  it("refuses a negative bill amount", () => {
    expect(
      reconciliationPatchSchema.safeParse({ expenseAmounts: { rent: -5 } })
        .success,
    ).toBe(false);
  });

  it("accepts a negative account balance", () => {
    expect(
      reconciliationPatchSchema.safeParse({ accountBalances: { a1: -5 } })
        .success,
    ).toBe(true);
  });
});

describe("patchPaths", () => {
  it("names each amount by its path", () => {
    expect(
      patchPaths({ accountBalances: { a1: 1500 }, expenseAmounts: { e1: 90 } }),
    ).toEqual({ "accountBalances/a1": 1500, "expenseAmounts/e1": 90 });
  });

  it("names each card balance by its own path", () => {
    expect(
      patchPaths({ cardBalances: { c1: { totalBalance: null } } }),
    ).toEqual({ "cardBalances/c1/totalBalance": null });
  });

  it("keeps a cleared amount already invested as null", () => {
    expect(patchPaths({ alreadyInvestedThisMonth: null })).toEqual({
      alreadyInvestedThisMonth: null,
    });
  });
});
