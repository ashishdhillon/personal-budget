import { describe, expect, it } from "vitest";

import { calculateReconciliation } from "@/lib/reconciliation/reconciliation-result";
import {
  makeInputs,
  rent,
  resultOf,
} from "@/lib/reconciliation/reconciliation-result-tests/fixtures";

const fixedRent = { ...rent, isFixed: true, typicalAmount: 1700 };

describe("calculateReconciliation — fixed expenses", () => {
  it("doesn't list a fixed expense as estimated", () => {
    const { estimatedExpenseIds } = calculateReconciliation(
      makeInputs({ expenseAmounts: {}, expenses: [fixedRent] }),
    );
    expect(estimatedExpenseIds).toEqual([]);
  });

  // Checking's $1,000 float plus the rent.
  it.each([
    ["no amount is entered", {}],
    ["an older amount was saved", { rent: 1600 }],
  ])("counts its current amount when %s", (_name, expenseAmounts) => {
    expect(
      resultOf({ expenseAmounts, expenses: [fixedRent] }).tierTargets.shortTerm,
    ).toBe(2700);
  });

  it("counts the amount kept by a past month", () => {
    expect(
      resultOf({
        expenseAmounts: {},
        expenses: [fixedRent],
        keptExpenseAmounts: { rent: 1600 },
      }).tierTargets.shortTerm,
    ).toBe(2600);
  });
});
