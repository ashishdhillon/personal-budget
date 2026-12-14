import { describe, expect, it } from "vitest";

import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import {
  type ReconciliationExpense,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";

import { rent, resultOf } from "./fixtures";

describe("calculateReconciliation — cash", () => {
  it("sums entered balances per cash tier", () => {
    expect(resultOf().cashBalances).toEqual({
      longTerm: 5000,
      reserve: 1000,
      shortTerm: 3000,
    });
  });

  it("takes the recommended buy out of long-term cash before targeting", () => {
    // 9000 cash − 200 invested − 2600 short-term − 2000 reserve
    expect(resultOf().tierTargets.longTerm).toBe(4200);
  });

  it("recommends transfers toward the tier targets", () => {
    expect(resultOf().tierTransfers).toEqual([
      {
        amount: 400,
        from: ReconciliationAccountTier.ShortTerm,
        to: ReconciliationAccountTier.Reserve,
      },
      {
        amount: 600,
        from: ReconciliationAccountTier.LongTerm,
        to: ReconciliationAccountTier.Reserve,
      },
    ]);
  });

  it("ignores an amount entered before an expense became NotSetAside", () => {
    const noLongerSetAside: ReconciliationExpense = {
      ...rent,
      type: ReconciliationExpenseType.NotSetAside,
    };
    expect(resultOf({ expenses: [noLongerSetAside] })).toEqual(
      resultOf({ expenseAmounts: {}, expenses: [] }),
    );
  });

  it("reports long-term cash left after the ledgers' cash portions", () => {
    expect(resultOf().unallocatedCash).toBe(4100);
  });
});
