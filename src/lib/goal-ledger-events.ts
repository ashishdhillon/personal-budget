import type { CalendarDay } from "@/lib/calendar-day";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { isGoalPurchase, isGoalTransferIn } from "@/lib/ledgers/goal-purchase";
import { groupLedgerDays } from "@/lib/reconciliation/ledger-balance";
import { dollarsToWholeCents } from "@/lib/reconciliation/to-cents";

export interface LedgerEventDay {
  date: CalendarDay;
  /** Deposits less expenses other than goal purchases, in cents. */
  netCents: number;
  purchases: { goalId: string; cents: number }[];
  /** Deposits that bring a goal's funding along with it (`isGoalTransferIn`). */
  transfersIn: { goalId: string; cents: number }[];
  closingGoalIds: string[];
  /** Goals deleted that day, which settle any money they still owe. */
  deletedGoalIds: string[];
}

function closingDays(goal: BudgetLedgerSavingsGoal): CalendarDay[] {
  return [
    // A goal closed and reopened on the same day never gave up its funding.
    ...goal.closedPeriods
      .filter((period) => period.closedAt < period.reopenedAt)
      .map((period) => period.closedAt),
    ...(goal.closedAt !== undefined ? [goal.closedAt] : []),
  ];
}

/**
 * The goal among `goals` that a transaction naming `goalId` on `date` belongs
 * to, if any. A goal that moved here later doesn't own a transfer from before
 * it arrived; a goal that moved away left a record (`movedGoalId`) that owns
 * this ledger's transactions from while it was here. With `unclaimed`, only
 * a record that claims no transfer in (`arrivalTransferId`) qualifies.
 */
function goalHolding(
  goals: BudgetLedgerSavingsGoal[],
  goalId: string,
  date: CalendarDay,
  { fromCreation, unclaimed }: { fromCreation: boolean; unclaimed: boolean },
): string | undefined {
  const qualifies = (candidate: BudgetLedgerSavingsGoal) =>
    !unclaimed || candidate.arrivalTransferId === undefined;
  const goal = goals.find((candidate) => candidate.id === goalId);
  if (
    goal !== undefined &&
    qualifies(goal) &&
    (!fromCreation || goal.createdAt === undefined || goal.createdAt <= date)
  )
    return goal.id;
  return goals.find(
    (candidate) =>
      candidate.movedGoalId === goalId &&
      qualifies(candidate) &&
      (candidate.createdAt === undefined || candidate.createdAt <= date) &&
      (candidate.deletedAt === undefined || date <= candidate.deletedAt),
  )?.id;
}

/**
 * The goal among `goals` that a transfer in naming `goalId` on `date`
 * brought here: the record that claims it (`arrivalTransferId`), so a goal
 * that moves away and back on one day takes each transfer in once. A
 * transfer no record claims, from before records claimed theirs, goes by
 * `goalHolding` among the records that claim none.
 */
function goalArrivingWith(
  goals: BudgetLedgerSavingsGoal[],
  goalId: string,
  date: CalendarDay,
  transferId: string | undefined,
): string | undefined {
  const claimant = goals.find(
    (candidate) =>
      transferId !== undefined &&
      candidate.arrivalTransferId === transferId &&
      (candidate.id === goalId || candidate.movedGoalId === goalId),
  );
  return (
    claimant?.id ??
    goalHolding(goals, goalId, date, { fromCreation: true, unclaimed: true })
  );
}

/**
 * The days a ledger's goal funding can change, in order: days with
 * transactions, goal closings or deletions, or goal settings changes
 * (`computeLedgerGoalFunding` replays them).
 */
export function ledgerEventDays(
  goals: BudgetLedgerSavingsGoal[],
  transactions: BudgetLedgerTransaction[],
): LedgerEventDay[] {
  const days = new Map<CalendarDay, LedgerEventDay>();
  const dayOf = (date: CalendarDay) => {
    let day = days.get(date);
    if (day === undefined) {
      day = {
        date,
        netCents: 0,
        purchases: [],
        transfersIn: [],
        closingGoalIds: [],
        deletedGoalIds: [],
      };
      days.set(date, day);
    }
    return day;
  };

  for (const ledgerDay of groupLedgerDays(transactions)) {
    const day = dayOf(ledgerDay.date);
    for (const tx of ledgerDay.transactions) {
      if (tx.goalId === undefined) continue;
      const cents = dollarsToWholeCents(tx.amount);
      // A purchase or transfer in that no goal here owns stays in the day's
      // net, as the plain expense or deposit it now is.
      if (isGoalPurchase(tx)) {
        const goalId = goalHolding(goals, tx.goalId, ledgerDay.date, {
          fromCreation: false,
          unclaimed: false,
        });
        if (goalId !== undefined) day.purchases.push({ goalId, cents });
      }
      if (isGoalTransferIn(tx)) {
        const goalId = goalArrivingWith(
          goals,
          tx.goalId,
          ledgerDay.date,
          tx.transferId,
        );
        if (goalId !== undefined) day.transfersIn.push({ goalId, cents });
      }
    }
    // The ledger's own daily net, with the goal purchases added back and the
    // goal transfers in taken out: they settle on their own in the replay.
    day.netCents =
      dollarsToWholeCents(ledgerDay.net) +
      day.purchases.reduce((sum, purchase) => sum + purchase.cents, 0) -
      day.transfersIn.reduce((sum, transfer) => sum + transfer.cents, 0);
  }
  for (const goal of goals) {
    for (const date of closingDays(goal))
      dayOf(date).closingGoalIds.push(goal.id);
    if (goal.deletedAt !== undefined)
      dayOf(goal.deletedAt).deletedGoalIds.push(goal.id);
    // A lowered target gives back its excess on the day it changed.
    for (const date of Object.keys(goal.priorSettings ?? {})) dayOf(date);
  }

  return [...days.values()].sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 : 0,
  );
}
