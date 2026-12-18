import type { GoalProgress } from "@/lib/goal-progress";

/**
 * A goal's progress bar in amounts. The bar spans the larger of the target
 * and what was spent; its parts, in order, are:
 */
export interface GoalBarParts {
  /** Funded: what the goal covers, past the target too. */
  funded: number;
  /** Spent ahead of its funding, up to the target. */
  owed: number;
  /** Spent ahead of its funding, past the target. */
  owedPastTarget: number;
  /** Below the target, neither funded nor spent: the empty track. */
  unfunded: number;
}

/** The coloured parts of a goal's bar, as percentages of its length. */
export type GoalBarSegments = Omit<GoalBarParts, "unfunded">;

/**
 * Splits a goal's bar into its parts. What the goal covers (`coveredAmount`)
 * is funded, and takes priority: it can run past the target. What it spent
 * beyond its funding is ahead of it, up to the target in one part and past
 * the target in another, so a goal funded for everything it spent has only
 * its funded part, however far past the target. At most three parts show at
 * once: the track takes what neither funding nor spending reached.
 */
export function goalBarParts(
  progress: Pick<GoalProgress, "coveredAmount" | "spentAmount">,
  targetAmount: number,
): GoalBarParts {
  const { coveredAmount: funded, spentAmount } = progress;
  return {
    funded,
    owed: Math.max(0, Math.min(spentAmount, targetAmount) - funded),
    owedPastTarget: Math.max(0, spentAmount - Math.max(funded, targetAmount)),
    unfunded: Math.max(0, targetAmount - Math.max(funded, spentAmount)),
  };
}

/**
 * A goal's bar as percentages of its length (`goalBarParts`). Within its
 * target the funded part is the funded percent, held below 100 until the
 * goal is funded.
 */
export function goalBarSegments(
  progress: Pick<
    GoalProgress,
    "coveredAmount" | "fundedPercent" | "spentAmount"
  >,
  targetAmount: number,
): GoalBarSegments {
  const span = Math.max(targetAmount, progress.spentAmount);
  if (span <= 0) return { funded: 0, owed: 0, owedPastTarget: 0 };
  const parts = goalBarParts(progress, targetAmount);
  const percent = (amount: number) => (amount / span) * 100;
  return {
    funded:
      progress.spentAmount <= targetAmount
        ? progress.fundedPercent
        : percent(parts.funded),
    owed: percent(parts.owed),
    owedPastTarget: percent(parts.owedPastTarget),
  };
}
