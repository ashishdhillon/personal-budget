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
 * this ledger's transactions from while it was here.
 */
function goalHolding(
  goals: BudgetLedgerSavingsGoal[],
  goalId: string,
  date: CalendarDay,
  { fromCreation }: { fromCreation: boolean },
): string | undefined {
  const goal = goals.find((candidate) => candidate.id === goalId);
  if (
    goal !== undefined &&
    (!fromCreation || goal.createdAt === undefined || goal.createdAt <= date)
  )
    return goal.id;
  return goals.find(
    (candidate) =>
      candidate.movedGoalId === goalId &&
      (candidate.createdAt === undefined || candidate.createdAt <= date) &&
      (candidate.deletedAt === undefined || date <= candidate.deletedAt),
  )?.id;
}

/**
 * The days a ledger's goal funding can change, in order: days with
 * transactions, goal closings, or goal settings changes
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
        });
        if (goalId !== undefined) day.purchases.push({ goalId, cents });
      }
      if (isGoalTransferIn(tx)) {
        const goalId = goalHolding(goals, tx.goalId, ledgerDay.date, {
          fromCreation: true,
        });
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
    // A lowered target gives back its excess on the day it changed.
    for (const date of Object.keys(goal.priorSettings ?? {})) dayOf(date);
  }

  return [...days.values()].sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 : 0,
  );
}
