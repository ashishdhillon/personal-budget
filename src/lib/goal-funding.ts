import { calendarDayMonthIndex, calendarDayOf } from "@/lib/calendar-day";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import type { GoalInflow } from "@/lib/goal-ledger-funding";
import { computeGoalProgress } from "@/lib/goal-progress";
import { rankedByPriority } from "@/lib/goal-reflow";

/**
 * Computes the average monthly amount a ledger's deposits offer its goals,
 * from the inflows of `computeLedgerGoalFunding`. That replay counts each
 * day's whole net deposit, cash or invested, leaving out goal purchases, and
 * only what is left once negative unassigned money is refilled. So the rate
 * projects exactly what funds goals, and fulfilling goals does not drag it
 * toward zero.
 *
 * The time window runs from the calendar month of the first inflow to the
 * calendar month of the reference date (exclusive of the start month — e.g.
 * January to June yields 5 months), clamped to a minimum of 1 month so a
 * single-month history still yields a meaningful rate. With no inflow, the
 * rate is 0.
 *
 * Only inflows on or before `referenceDate` are included — future-dated
 * entries (possible via the deposit dialog) are excluded from both the sum
 * and the window's start, so they cannot inflate the projected rate. Inflow
 * dates are calendar days, so they are compared with the local calendar day
 * of `referenceDate`: a deposit dated "today" is always included, whatever
 * the caller's UTC offset.
 */
export function computeMonthlyDepositRate(
  inflows: GoalInflow[],
  referenceDate: Date = new Date(),
): number {
  const referenceDay = calendarDayOf(referenceDate);
  const counted = inflows.filter((inflow) => inflow.date <= referenceDay);
  const firstDay = counted[0]?.date;
  if (firstDay === undefined) return 0;

  const total = counted.reduce((sum, inflow) => sum + inflow.amount, 0);
  const refMonths = referenceDate.getFullYear() * 12 + referenceDate.getMonth();
  const monthsElapsed = Math.max(
    1,
    refMonths - calendarDayMonthIndex(firstDay),
  );

  return total / monthsElapsed;
}

/**
 * Computes the Zipf weight for each goal in the set, normalised so all shares
 * sum to 1. Weights go by rank (`rankedByPriority`), as the ledger's replay
 * funds goals, so gaps in the priority numbers change nothing. The harmonic sum is computed once for the entire set, making this
 * O(n) regardless of how many per-goal projections are subsequently derived.
 *
 * Returns an empty Map when the harmonic sum is 0, which occurs when `goals`
 * is empty or when all goals have non-finite priorities.
 */
export function computeZipfShares(
  goals: Pick<FundedSavingsGoal, "id" | "priority">[],
): Map<string, number> {
  const ranked = rankedByPriority(goals);
  const harmonic = ranked.reduce((sum, g) => sum + 1 / g.priority, 0);
  if (harmonic === 0) return new Map();
  return new Map(ranked.map((g) => [g.id, 1 / g.priority / harmonic]));
}

/**
 * Projects the date by which the given goal will be fully funded, given a
 * precomputed Zipf share for that goal and the ledger's monthly allocation.
 *
 * Returns `undefined` when:
 * - `monthlyAllocation` is 0 or `share` is 0 (cannot project without income)
 * - The goal has nothing left to fund (see `computeGoalProgress`)
 *
 * Prefer this function in loops where multiple goals share the same denominator
 * set — precompute shares with `computeZipfShares` and pass each goal's share
 * here to keep the total work O(n) instead of O(n²).
 */
export function computeGoalEtaFromShare(
  goal: FundedSavingsGoal,
  share: number,
  monthlyAllocation: number,
  referenceDate: Date = new Date(),
): Date | undefined {
  const remaining = computeGoalProgress(goal).leftToFund;
  if (remaining <= 0) return undefined;

  const monthlyForGoal = monthlyAllocation * share;
  if (!(monthlyForGoal > 0)) return undefined;

  const monthsNeeded = Math.ceil(remaining / monthlyForGoal);

  return new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth() + monthsNeeded,
    1,
  );
}

/**
 * Projects the date by which the given goal will be fully funded, based on a
 * Zipf-weighted share of the ledger's monthly deposit allocation.
 *
 * Returns `undefined` when:
 * - `monthlyAllocation` is 0 (cannot project without income data)
 * - The goal has nothing left to fund (see `computeGoalProgress`)
 *
 * `allGoals` must include `goal` itself so that the Zipf denominator is
 * computed correctly across all competing goals.
 *
 * When projecting ETAs for multiple goals that share the same denominator set,
 * prefer `computeZipfShares` + `computeGoalEtaFromShare` to avoid recomputing
 * the harmonic sum for each goal.
 */
export function computeGoalEta(
  goal: FundedSavingsGoal,
  allGoals: Pick<FundedSavingsGoal, "priority">[],
  monthlyAllocation: number,
  referenceDate: Date = new Date(),
): Date | undefined {
  if (monthlyAllocation === 0) return undefined;

  const harmonic = allGoals.reduce((sum, g) => sum + 1 / g.priority, 0);
  const share = harmonic === 0 ? 0 : 1 / goal.priority / harmonic;

  return computeGoalEtaFromShare(goal, share, monthlyAllocation, referenceDate);
}
