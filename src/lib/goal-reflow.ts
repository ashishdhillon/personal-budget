import type { CalendarDay } from "@/lib/calendar-day";
import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { allocateDeposit } from "@/lib/goal-allocation";

/**
 * Whether a goal takes funding on `day`: on or after the day it was created,
 * before the day it closed, and outside any earlier closed period. A goal
 * with no `createdAt` counts as open from the ledger's start.
 */
export function isGoalOpenOn(
  goal: Pick<
    BudgetLedgerSavingsGoal,
    "closedAt" | "closedPeriods" | "createdAt"
  >,
  day: CalendarDay,
): boolean {
  if (goal.createdAt !== undefined && day < goal.createdAt) return false;
  if (goal.closedAt !== undefined && day >= goal.closedAt) return false;
  return !goal.closedPeriods.some(
    (period) => day >= period.closedAt && day < period.reopenedAt,
  );
}

/**
 * The day a goal closed, if it is closed on `day` and not deleted by then:
 * the closing that `day` falls in, whether it is the goal's current one or a
 * closed period it has since reopened from. A closed goal still owed money
 * for its purchases keeps being repaid while closed; a deleted one doesn't.
 */
export function closedSince(
  goal: Pick<
    BudgetLedgerSavingsGoal,
    "closedAt" | "closedPeriods" | "deletedAt"
  >,
  day: CalendarDay,
): CalendarDay | undefined {
  if (goal.deletedAt !== undefined && day >= goal.deletedAt) return undefined;
  if (goal.closedAt !== undefined && day >= goal.closedAt) return goal.closedAt;
  return goal.closedPeriods.find(
    (period) => day >= period.closedAt && day < period.reopenedAt,
  )?.closedAt;
}

/** A goal that can take funding, with how much more it can take. */
export interface ReflowRecipient {
  id: string;
  priority: number;
  /**
   * What the goal can still take: up to its target, or up to what it spent if
   * that is more, so a goal that owes for its purchases is repaid.
   */
  roomCents: number;
}

/**
 * Each goal with its rank in place of its priority: 1 for the highest
 * priority, counting distinct priorities only, so gaps change nothing and
 * equal priorities share a rank. `ledgerReflowRecipients` already passes
 * whole-number ranks in order (`inRankOrder`), with each closing or closed
 * goal on a rank of its own. Funding is weighted by rank.
 */
export function rankedByPriority<T extends Pick<ReflowRecipient, "priority">>(
  goals: T[],
): T[] {
  const keys = [...new Set(goals.map((goal) => goal.priority))].sort(
    (a, b) => a - b,
  );
  return goals.map((goal) => ({
    ...goal,
    priority: keys.indexOf(goal.priority) + 1,
  }));
}

/**
 * Flows money into goals' funding: the one place that decides how money that
 * comes to a ledger is shared among its goals. Deposits and the unspent
 * funding of a closing goal both come through here, and so does repaying a
 * goal, open or closed, that owes for purchases beyond its funding.
 *
 * `amountCents` is split across `recipients` by funding priority (the Zipf
 * weights of `allocateDeposit`), never giving a goal more than its room.
 * Weights go by rank among the recipients, not by the priority numbers
 * themselves: a gap left by a goal that isn't taking funding that day
 * changes nothing, and equal priorities share a rank. What a full goal
 * would have taken goes to the others by the same weights; what no goal can
 * take is left over, as unassigned ledger money. Pure and deterministic.
 *
 * @returns The cents each recipient receives, keyed by goal id. Recipients
 *   that get nothing are left out.
 */
export function reflowToLedgerGoals(
  recipients: ReflowRecipient[],
  amountCents: number,
): Record<string, number> {
  const ranked = rankedByPriority(recipients);
  const added: Record<string, number> = {};
  let remaining = amountCents;
  const roomLeft = (r: ReflowRecipient) => r.roomCents - (added[r.id] ?? 0);

  while (remaining > 0) {
    const open = ranked.filter((r) => roomLeft(r) > 0);
    if (open.length === 0) break;

    const shares = allocateDeposit(open, remaining);
    let anyCapped = false;
    for (const recipient of open) {
      const share = shares[recipient.id] ?? 0;
      const given = Math.min(share, roomLeft(recipient));
      if (given < share) anyCapped = true;
      added[recipient.id] = (added[recipient.id] ?? 0) + given;
      remaining -= given;
    }
    if (!anyCapped) break;
  }

  return Object.fromEntries(
    Object.entries(added).filter(([, cents]) => cents > 0),
  );
}
