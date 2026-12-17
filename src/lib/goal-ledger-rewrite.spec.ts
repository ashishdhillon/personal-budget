import { describe, expect, it } from "vitest";

import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { rewriteLedgerGoals } from "@/lib/goal-ledger-rewrite";

const stored = {
  trip: { name: "Trip", targetAmount: 3000, priority: 1, kind: "multi" },
  sofa: {
    name: "Sofa",
    targetAmount: 800,
    priority: 2,
    kind: "multi",
    closedAt: "2026-02-01",
    deletedAt: "2026-02-01",
    futureField: "kept",
  },
};

/** Rewrites `stored` with `change`, as of 2026-03-01. */
function rewrite(
  change: (goals: BudgetLedgerSavingsGoal[]) => BudgetLedgerSavingsGoal[],
  removedId?: string,
) {
  return rewriteLedgerGoals(
    stored,
    "ledger-1",
    change,
    "2026-03-01",
    removedId,
  );
}

describe("rewriteLedgerGoals — deleted goals", () => {
  it("never gives a deleted goal to the change", () => {
    let given: string[] = [];
    rewrite((goals) => {
      given = goals.map((goal) => goal.id);
      return goals;
    });
    expect(given).toEqual(["trip"]);
  });

  it("writes a deleted goal back as stored", () => {
    expect(rewrite((goals) => goals)?.["sofa"]).toEqual(stored.sofa);
  });

  it("declines to remove a goal deleted already", () => {
    expect(rewrite((goals) => goals, "sofa")).toBeUndefined();
  });
});
