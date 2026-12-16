import type { CalendarDay } from "@/lib/calendar-day";
import {
  type BudgetLedgerSavingsGoal,
  type FirebaseBudgetLedgerSavingsGoal,
  isGoalOpen,
  type SavingsGoalKind,
} from "@/lib/firebase/schema/savings-goals";

/** The ledger's open goals, in priority order and numbered from 1. */
function renumberOpenGoals(
  goals: BudgetLedgerSavingsGoal[],
): BudgetLedgerSavingsGoal[] {
  return goals
    .filter(isGoalOpen)
    .sort((a, b) => a.priority - b.priority)
    .map((goal, index) => ({ ...goal, priority: index + 1 }));
}

/**
 * Closes a goal among its ledger's goals: the ledger's other open goals close
 * up the gap in priorities. Its unspent funding flows to them on `closedAt`
 * as the ledger is replayed (`computeLedgerGoalFunding`).
 *
 * @param closedAt - The calendar day of closing, as `YYYY-MM-DD`. A day
 *   before the goal was created or last reopened, such as a backdated
 *   purchase's, closes it on that later day instead: closing never reaches
 *   back past the time the goal was last open.
 * @returns Every goal of the ledger after closing, or `undefined` when the
 *   goal is missing or already closed.
 */
export function closeGoalAmong(
  goals: BudgetLedgerSavingsGoal[],
  goalId: string,
  closedAt: CalendarDay,
): BudgetLedgerSavingsGoal[] | undefined {
  const goal = goals.find((g) => g.id === goalId);
  if (goal === undefined || !isGoalOpen(goal)) return undefined;
  const closingDay = closingDayFrom(
    goal.createdAt,
    goal.closedPeriods,
    closedAt,
  );

  return [
    ...goals.filter((g) => g.id !== goalId && !isGoalOpen(g)),
    { ...goal, closedAt: closingDay },
    ...renumberOpenGoals(goals.filter((g) => g.id !== goalId)),
  ];
}

/**
 * Reopens a closed goal as the ledger's lowest-priority open goal. The days
 * it was closed are kept as a closed period, so it takes no funding for them
 * and the funding it gave up when closing stays with the other goals; it
 * fills again from `reopenedAt` on.
 *
 * @param reopenedAt - The calendar day of reopening, as `YYYY-MM-DD`.
 * @returns Every goal of the ledger after reopening, or `undefined` when the
 *   goal is missing or already open.
 */
export function reopenGoalAmong(
  goals: BudgetLedgerSavingsGoal[],
  goalId: string,
  reopenedAt: CalendarDay,
): BudgetLedgerSavingsGoal[] | undefined {
  const goal = goals.find((g) => g.id === goalId);
  if (goal?.closedAt === undefined) return undefined;

  const open = renumberOpenGoals(goals);
  const { closedAt, ...rest } = goal;
  const reopened: BudgetLedgerSavingsGoal = {
    ...rest,
    closedPeriods: [...goal.closedPeriods, { closedAt, reopenedAt }],
    priority: open.length + 1,
  };
  return [
    ...goals.filter((g) => g.id !== goalId && !isGoalOpen(g)),
    ...open,
    reopened,
  ];
}

/**
 * Whether a goal may become `kind`. Any goal may become multi-purchase, even
 * once closed; a goal may become single-purchase only while it has no
 * purchases, since its one purchase is what closes it.
 */
export function canSwitchGoalKind(
  goal: Pick<BudgetLedgerSavingsGoal, "purchases">,
  kind: SavingsGoalKind,
): boolean {
  return kind === "multi" || goal.purchases.length === 0;
}

/**
 * `day`, or the day the goal was created or last reopened if later: closing
 * never reaches back past the time the goal was last open.
 */
function closingDayFrom(
  createdAt: CalendarDay | undefined,
  closedPeriods: Iterable<{ reopenedAt: CalendarDay }>,
  day: CalendarDay,
): CalendarDay {
  return [
    createdAt,
    ...[...closedPeriods].map((p) => p.reopenedAt),
  ].reduce<CalendarDay>(
    (latest, candidate) =>
      candidate !== undefined && candidate > latest ? candidate : latest,
    day,
  );
}

/**
 * The day a goal that closed when `purchaseId` was recorded should now close,
 * following that purchase to `newDate`: a single-purchase goal closed on the
 * day of this, its latest, purchase (no earlier than it was created or last
 * reopened, `closingDayFrom`). `undefined` for a goal closed by hand, on
 * another purchase, or since deleted, which keeps its closing day.
 */
export function purchaseClosingDay(
  goal: Partial<FirebaseBudgetLedgerSavingsGoal>,
  purchaseId: string,
  newDate: CalendarDay,
): CalendarDay | undefined {
  const purchase = goal.purchases?.[purchaseId];
  // A deleted goal stays closed where it was: it must never take funding
  // after it was deleted.
  if (
    goal.kind !== "single" ||
    purchase === undefined ||
    goal.deletedAt !== undefined
  )
    return undefined;
  const periods = Object.values(goal.closedPeriods ?? {});
  const isLatest = Object.entries(goal.purchases ?? {}).every(
    ([id, other]) => id === purchaseId || other.date < purchase.date,
  );
  return isLatest &&
    goal.closedAt === closingDayFrom(goal.createdAt, periods, purchase.date)
    ? closingDayFrom(goal.createdAt, periods, newDate)
    : undefined;
}
