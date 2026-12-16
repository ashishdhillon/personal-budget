import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals/types";

/** Whether the goal was deleted: kept only for its ledger's history. */
export function isGoalDeleted(
  goal: Pick<BudgetLedgerSavingsGoal, "deletedAt">,
) {
  return goal.deletedAt !== undefined;
}

/** Whether the goal is still open: taking funding and purchases. */
export function isGoalOpen(goal: Pick<BudgetLedgerSavingsGoal, "closedAt">) {
  return goal.closedAt === undefined;
}
