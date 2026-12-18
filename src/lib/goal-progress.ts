import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";

/**
 * Where a goal stands against its target: still being funded, funded in full,
 * or with purchases past its target. An overspent goal is also covered in full
 * (its funding rises to what was spent), but it reads as overspent, never as
 * funded.
 */
export type GoalStanding = "funded" | "funding" | "overspent";

export interface GoalProgress {
  /** What the goal has used of its target: funded so far, or spent if more. */
  coveredAmount: number;
  /** Set aside for the goal and not yet spent. */
  fundedAvailable: number;
  /**
   * The share of the target covered, as a whole percentage: held at 99 until
   * the target is reached, so it reads 100 only once it is.
   */
  fundedPercent: number;
  /**
   * Purchases have used up the target, or gone past it. Only a fact about the
   * goal: a goal is done when its owner closes it, so this never means it
   * should close.
   */
  isFullySpent: boolean;
  /** What still has to be set aside before the target is reached. */
  leftToFund: number;
  /** What is left of the target to spend. */
  leftToSpend: number;
  /** How far purchases have gone past the target; 0 until they do. */
  overTargetAmount: number;
  /** The target less what was spent; negative once spending passes it. */
  remainingTarget: number;
  /** Total of the goal's purchases. */
  spentAmount: number;
  standing: GoalStanding;
}

function goalStanding(
  targetAmount: number,
  coveredAmount: number,
  overTargetAmount: number,
): GoalStanding {
  if (overTargetAmount > 0) return "overspent";
  return targetAmount > 0 && coveredAmount >= targetAmount
    ? "funded"
    : "funding";
}

function fundedPercent(
  standing: GoalStanding,
  targetAmount: number,
  coveredAmount: number,
): number {
  if (standing !== "funding") return 100;
  return targetAmount > 0
    ? Math.min(99, Math.floor((coveredAmount / targetAmount) * 100))
    : 0;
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
  const remainingTarget = roundCents(goal.targetAmount - spentAmount);
  const overTargetAmount = Math.max(0, -remainingTarget);
  const standing = goalStanding(
    goal.targetAmount,
    coveredAmount,
    overTargetAmount,
  );
  return {
    coveredAmount,
    fundedAvailable: roundCents(coveredAmount - spentAmount),
    fundedPercent: fundedPercent(standing, goal.targetAmount, coveredAmount),
    isFullySpent: spentAmount > 0 && remainingTarget <= 0,
    leftToFund: Math.max(0, roundCents(goal.targetAmount - coveredAmount)),
    leftToSpend: Math.max(0, remainingTarget),
    overTargetAmount,
    remainingTarget,
    spentAmount,
    standing,
  };
}

/** A goal's progress bar, as percentages of the bar's full length. */
export interface GoalBarSegments {
  /** The funded segment, never below zero. */
  funded: number;
  /** The segment past the target, shown only once spending passes it. */
  overspent: number;
}

/**
 * Splits a goal's bar into its funded and overspent segments. The bar spans
 * the larger of the target and what was spent, so an overspent goal's bar
 * shows its target funded and, after it, how far purchases went past it.
 */
export function goalBarSegments(
  progress: Pick<GoalProgress, "fundedPercent" | "spentAmount" | "standing">,
  targetAmount: number,
): GoalBarSegments {
  if (progress.standing !== "overspent") {
    return { funded: progress.fundedPercent, overspent: 0 };
  }
  const funded = Math.max(0, (targetAmount / progress.spentAmount) * 100);
  return { funded, overspent: 100 - funded };
}

/**
 * What a goal would become with a new target: fully spent once its
 * purchases cover the target, else left with excess funding once the target
 * is below its funding (the replay hands the excess to the ledger's other open
 * goals). A target equal to the funding changes nothing worth noting.
 */
export function targetChangeOutcome(
  goal: Pick<FundedSavingsGoal, "fundedAmount" | "purchases">,
  targetAmount: number,
): "excess-funding" | "fully-spent" | undefined {
  const progress = computeGoalProgress({ ...goal, targetAmount });
  if (progress.isFullySpent) {
    return "fully-spent";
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
