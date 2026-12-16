import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";

export interface GoalProgress {
  /** What the goal has used of its target: funded so far, or spent if more. */
  coveredAmount: number;
  /** Set aside for the goal and not yet spent. */
  fundedAvailable: number;
  isFullyFunded: boolean;
  /** What still has to be set aside before the target is reached. */
  leftToFund: number;
  /** What is left of the target to spend. */
  leftToSpend: number;
  /** The target less what was spent; negative once spending passes it. */
  remainingTarget: number;
  /** Total of the goal's purchases. */
  spentAmount: number;
}

function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Derives a goal's figures from its stored target, funding and purchases.
 *
 * `fundedAmount` counts everything set aside for the goal, spent or not, so a
 * purchase moves money from "funded" to "spent" without changing what is left
 * to fund. A purchase larger than the funding so far uses up the target as if
 * it had been funded: the rest was paid from the ledger's other cash, and the
 * goal does not ask for that money again. Funding added later repays that
 * spending first: it counts towards the target only once `fundedAmount`
 * passes what was spent.
 */
export function computeGoalProgress(
  goal: Pick<
    BudgetLedgerSavingsGoal,
    "fundedAmount" | "purchases" | "targetAmount"
  >,
): GoalProgress {
  const spentAmount = roundCents(
    goal.purchases.reduce((sum, purchase) => sum + purchase.amount, 0),
  );
  const coveredAmount = Math.max(goal.fundedAmount, spentAmount);
  return {
    coveredAmount,
    fundedAvailable: roundCents(coveredAmount - spentAmount),
    isFullyFunded: goal.targetAmount > 0 && coveredAmount >= goal.targetAmount,
    leftToFund: Math.max(0, roundCents(goal.targetAmount - coveredAmount)),
    leftToSpend: Math.max(0, roundCents(goal.targetAmount - spentAmount)),
    remainingTarget: roundCents(goal.targetAmount - spentAmount),
    spentAmount,
  };
}

/**
 * What a goal would become with a new target: ready to close once its
 * purchases cover the target, else fully funded once its funding does.
 */
export function targetChangeOutcome(
  goal: Pick<BudgetLedgerSavingsGoal, "fundedAmount" | "purchases">,
  targetAmount: number,
): "fully-funded" | "ready-to-close" | undefined {
  const progress = computeGoalProgress({ ...goal, targetAmount });
  if (progress.spentAmount > 0 && progress.remainingTarget <= 0) {
    return "ready-to-close";
  }
  return progress.isFullyFunded ? "fully-funded" : undefined;
}
