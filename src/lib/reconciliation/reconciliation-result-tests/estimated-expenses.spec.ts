import { describe, expect, it } from "vitest";

import { calculateReconciliation } from "@/lib/reconciliation/reconciliation-result";
import {
  makeInputs,
  rent,
  resultOf,
} from "@/lib/reconciliation/reconciliation-result-tests/fixtures";

describe("calculateReconciliation — estimated expenses", () => {
  it("returns a result when an expense amount isn't entered", () => {
    const outcome = calculateReconciliation(makeInputs({ expenseAmounts: {} }));
    expect(outcome.result).toBeDefined();
  });

  it("lists the expense with no amount as estimated", () => {
    const outcome = calculateReconciliation(makeInputs({ expenseAmounts: {} }));
    expect(outcome.estimatedExpenseIds).toEqual(["rent"]);
  });

  it("lists no estimated expense once every amount is entered", () => {
    const outcome = calculateReconciliation(makeInputs());
    expect(outcome.estimatedExpenseIds).toEqual([]);
  });

  it("counts an estimated expense at its expected amount", () => {
    // Checking's float of 1000 plus rent's expected 1500.
    const result = resultOf({ expenseAmounts: {} });
    expect(result.tierTargets.shortTerm).toBe(1000 + rent.typicalAmount);
  });

  it("lists estimated expenses while a balance is still missing", () => {
    const outcome = calculateReconciliation(
      makeInputs({ accountBalances: {}, expenseAmounts: {} }),
    );
    expect(outcome.estimatedExpenseIds).toEqual(["rent"]);
  });
});
