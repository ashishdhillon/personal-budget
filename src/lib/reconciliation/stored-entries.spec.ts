import { describe, expect, it } from "vitest";

import { makeReconciliation } from "@/lib/reconciliation/fixtures";
import { storedEntries } from "@/lib/reconciliation/stored-entries";

describe("storedEntries", () => {
  it("counts a month with nothing stored as blank", () => {
    expect(storedEntries(undefined)).toEqual({
      accountBalances: {},
      alreadyInvestedThisMonth: 0,
      cardBalances: {},
      expenseAmounts: {},
      holdingBalances: {},
    });
  });

  it("counts an amount already invested not yet entered as nothing", () => {
    expect(
      storedEntries(makeReconciliation({ alreadyInvestedThisMonth: undefined }))
        .alreadyInvestedThisMonth,
    ).toBe(0);
  });
});
