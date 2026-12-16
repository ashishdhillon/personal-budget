import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";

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
 * Derives a goal's figures from its target, its funding (derived from its
 * ledger, see `computeLedgerGoalFunding`) and its purchases.
 *
 * `fundedAmount` counts everything set aside for the goal, spent or not, so a
 * purchase moves money from "funded" to "spent" without changing what is left
 * to fund. Derived funding is never below what was spent: a purchase beyond
 * the goal's funding is paid from the ledger's unassigned money and raises
 * the funding to match. Figures still use the larger of the two, so a
 * purchase not linked to a ledger expense also uses up the target.
 */
export function computeGoalProgress(
  goal: Pick<FundedSavingsGoal, "fundedAmount" | "purchases" | "targetAmount">,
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
 * purchases cover the target, else left with excess funding once the target
 * is below its funding (the replay hands the excess to the ledger's other open
 * goals). A target equal to the funding changes nothing worth noting.
 */
export function targetChangeOutcome(
  goal: Pick<FundedSavingsGoal, "fundedAmount" | "purchases">,
  targetAmount: number,
): "excess-funding" | "ready-to-close" | undefined {
  const progress = computeGoalProgress({ ...goal, targetAmount });
  if (progress.spentAmount > 0 && progress.remainingTarget <= 0) {
    return "ready-to-close";
  }
  return targetAmount < progress.coveredAmount ? "excess-funding" : undefined;
}

/**
 * Whether a goal's target is above its ledger's cash cap. Deposits fund goals
 * in full, cash or invested, so such a goal's funding partly sits in the
 * ledger's investments, and buying it draws on them. Worth warning about only
 * while the goal is open.
 */
export function isTargetAboveCashCap(
  targetAmount: number,
  cashCap: number | undefined,
): cashCap is number {
  return cashCap !== undefined && targetAmount > cashCap;
}
