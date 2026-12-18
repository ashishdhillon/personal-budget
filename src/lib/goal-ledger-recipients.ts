import type { CalendarDay } from "@/lib/calendar-day";
import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import {
  closedSince,
  isGoalOpenOn,
  type ReflowRecipient,
} from "@/lib/goal-reflow";
import { goalSettingsOn } from "@/lib/goal-settings";
import { dollarsToWholeCents } from "@/lib/reconciliation/to-cents";
import { settingsInForceBefore } from "@/lib/settings-history";

/** Each goal's funding and spending so far in a replay, in cents by goal id. */
export interface GoalBalances {
  funded: ReadonlyMap<string, number>;
  spent: ReadonlyMap<string, number>;
}

/**
 * What a goal can be funded up to on `date`, in cents: its target in force
 * that day, or what it has spent if that is more, so a goal bought ahead of
 * its funding is owed the difference. The stored target never changes, so
 * deleting a purchase brings the cap back down to it.
 */
export function goalCapCents(
  goal: BudgetLedgerSavingsGoal,
  date: CalendarDay,
  spentCents: number,
): number {
  return Math.max(
    dollarsToWholeCents(goalSettingsOn(goal, date).targetAmount),
    spentCents,
  );
}

/** What a goal owes for purchases beyond its funding, in cents; 0 if none. */
export function owedCents(goalId: string, balances: GoalBalances): number {
  return Math.max(
    0,
    (balances.spent.get(goalId) ?? 0) - (balances.funded.get(goalId) ?? 0),
  );
}

/** The same goal across its records here, before and after a move. */
const identity = (goal: BudgetLedgerSavingsGoal) => goal.movedGoalId ?? goal.id;

/**
 * A goal that moves away and back on one day shares that day once, through
 * whichever of its records here arrived first: the funding a later one
 * brings already holds that share (`moveGoalWithFunding` replays through the
 * move day). Move ids are push keys, so they sort in the order the moves were
 * made, and a record that claims no arrival was here first.
 */
function isBackOn(
  goals: BudgetLedgerSavingsGoal[],
  goal: BudgetLedgerSavingsGoal,
  date: CalendarDay,
): boolean {
  const arrival = goal.arrivalTransferId;
  return (
    arrival !== undefined &&
    goal.createdAt === date &&
    goals.some(
      (other) =>
        other.id !== goal.id &&
        identity(other) === identity(goal) &&
        // It took part that day: open, or closing as it left.
        (isGoalOpenOn(other, date) || other.closedAt === date) &&
        (other.arrivalTransferId === undefined ||
          other.arrivalTransferId < arrival),
    )
  );
}

/** A goal taking a share that day, before its rank among the others. */
interface Placed {
  /** The day it closed, if it is closing that day or closed. */
  closedOn?: CalendarDay;
  goal: BudgetLedgerSavingsGoal;
  /** Its priority that day. */
  priority: number;
  roomCents: number;
}

function placedOn(
  goals: BudgetLedgerSavingsGoal[],
  goal: BudgetLedgerSavingsGoal,
  date: CalendarDay,
  closingToday: readonly string[],
  balances: GoalBalances,
): Placed[] {
  if (isBackOn(goals, goal, date)) return [];
  const started = goal.createdAt === undefined || goal.createdAt <= date;
  const funded = balances.funded.get(goal.id) ?? 0;
  const spent = balances.spent.get(goal.id) ?? 0;
  const cap = goalCapCents(goal, date, spent);
  const { priority } = goalSettingsOn(goal, date);
  if (isGoalOpenOn(goal, date)) {
    return [{ goal, priority, roomCents: Math.max(0, cap - funded) }];
  }
  if (started && closingToday.includes(goal.id)) {
    // A goal deleted that day while it owes takes no share of the day's
    // deposits: unassigned money settles what it owes instead.
    const owesOnDeletion = goal.deletedAt === date && spent > funded;
    const roomCents = owesOnDeletion ? 0 : Math.max(0, cap - funded);
    return [{ closedOn: date, goal, priority, roomCents }];
  }
  const closedOn = started ? closedSince(goal, date) : undefined;
  const owed = owedCents(goal.id, balances);
  if (closedOn === undefined || owed === 0) return [];
  return [{ closedOn, goal, priority, roomCents: owed }];
}

/** Whether a goal was open at the end of the day before `day`. */
function wasOpenBefore(goal: BudgetLedgerSavingsGoal, day: CalendarDay) {
  if (goal.createdAt !== undefined && goal.createdAt >= day) return false;
  if (goal.closedAt !== undefined && goal.closedAt < day) return false;
  return !goal.closedPeriods.some(
    (period) => period.closedAt < day && day <= period.reopenedAt,
  );
}

/** A goal's priority at the end of the day before `day`. */
const priorityBefore = (goal: BudgetLedgerSavingsGoal, day: CalendarDay) =>
  settingsInForceBefore(
    { priority: goal.priority, targetAmount: goal.targetAmount },
    goal.priorSettings,
    day,
  ).priority;

/**
 * The goals taking a share in rank order. The open goals keep their order
 * by priority. Each closing or closed goal then goes just after the last of
 * them, open or closed, that ranked above it the day before it closed,
 * matched across moves, or first if none of those is still taking a share.
 * Goals are placed latest-closed first: a goal that ranked above another
 * when it closed was open then, so it closed later or the same day from a
 * better priority, and is already in place.
 */
function inRankOrder(
  goals: BudgetLedgerSavingsGoal[],
  placed: Placed[],
): Placed[][] {
  const order: Placed[][] = [];
  const open = placed
    .filter((p) => p.closedOn === undefined)
    .sort((a, b) => a.priority - b.priority);
  for (const p of open) {
    const last = order.at(-1)?.[0];
    if (last?.closedOn === undefined && last?.priority === p.priority) {
      order[order.length - 1]?.push(p); // Equal priorities share a rank.
    } else order.push([p]);
  }
  const closed = placed
    .flatMap((p) =>
      p.closedOn === undefined ? [] : [{ ...p, closedOn: p.closedOn }],
    )
    .sort(
      (a, b) =>
        b.closedOn.localeCompare(a.closedOn) ||
        priorityBefore(a.goal, a.closedOn) -
          priorityBefore(b.goal, b.closedOn) ||
        a.goal.id.localeCompare(b.goal.id),
    );
  for (const p of closed) {
    const closedWith = priorityBefore(p.goal, p.closedOn);
    const wasAbove = new Set(
      goals
        .filter(
          (other) =>
            identity(other) !== identity(p.goal) &&
            wasOpenBefore(other, p.closedOn) &&
            priorityBefore(other, p.closedOn) < closedWith,
        )
        .map(identity),
    );
    const above = order.findLastIndex((rank) =>
      rank.some((other) => wasAbove.has(identity(other.goal))),
    );
    order.splice(above + 1, 0, [p]);
  }
  return order;
}

/**
 * The goals that take a share of money coming to the ledger on `date`, each
 * with its room and its rank (1 the best, as `priority`): the goals open that
 * day, up to their cap (`goalCapCents`); the goals closing that day
 * (`closingToday`), likewise; and the closed goals still owed for their
 * purchases, up to what they owe. A closing or closed goal ranks where it
 * stood when it closed (`inRankOrder`).
 */
export function ledgerReflowRecipients(
  goals: BudgetLedgerSavingsGoal[],
  date: CalendarDay,
  closingToday: readonly string[],
  balances: GoalBalances,
): ReflowRecipient[] {
  const placed = goals.flatMap((goal) =>
    placedOn(goals, goal, date, closingToday, balances),
  );
  return inRankOrder(goals, placed).flatMap((rank, index) =>
    rank.map((p) => ({
      id: p.goal.id,
      priority: index + 1,
      roomCents: p.roomCents,
    })),
  );
}
