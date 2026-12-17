import { todayCalendarDay } from "@/lib/calendar-day";
import type {
  BudgetLedgerSavingsGoal,
  SavingsGoalKind,
} from "@/lib/firebase/schema/savings-goals";
import {
  canSwitchGoalKind,
  closeGoalAmong,
  reopenGoalAmong,
} from "@/lib/goal-closing";
import {
  type CancelledPurchase,
  type GoalReopenResult,
  purchaseCancelledOnReopen,
  reopenGoalCancellingPurchase,
} from "@/lib/goal-reopen";
import { changeLedgerGoals } from "@/services/savings-goals";
import { runUserDataTransaction } from "@/services/user-data-transaction";

/**
 * Closes a goal without recording another purchase. Its unspent funding flows
 * to the ledger's other open goals from today (see `closeGoalAmong`). Refused for a goal
 * that has closed or gone meanwhile.
 */
export async function closeGoal(
  uid: string,
  goal: BudgetLedgerSavingsGoal,
): Promise<void> {
  const saved = await changeLedgerGoals(uid, goal.ledgerId, (goals) =>
    closeGoalAmong(goals, goal.id, todayCalendarDay()),
  );
  if (!saved) {
    throw new Error(`Savings goal ${goal.id} is no longer open`);
  }
}

/**
 * Reopens a closed goal: it fills again from today (see `reopenGoalAmong`).
 * A single-purchase goal's purchase is undone with it instead: the purchase,
 * its expense and the closing it caused are removed, all in one transaction
 * over the user's data (`reopenGoalCancellingPurchase`). Refused for a goal
 * that has reopened or gone meanwhile, and for one stored with a purchase to
 * cancel that `goal` didn't show yet.
 *
 * @returns The cancelled purchase's details, to record it again, if any.
 */
export async function reopenGoal(
  uid: string,
  goal: BudgetLedgerSavingsGoal,
): Promise<CancelledPurchase | undefined> {
  const reopenedAt = todayCalendarDay();
  if (purchaseCancelledOnReopen(goal) === undefined) {
    // Nothing to cancel: only the ledger's goals change. Refused if the
    // stored goal has a purchase this copy hadn't caught up with.
    const saved = await changeLedgerGoals(uid, goal.ledgerId, (goals) => {
      const current = goals.find((g) => g.id === goal.id);
      if (current === undefined || purchaseCancelledOnReopen(current)) {
        return undefined;
      }
      return reopenGoalAmong(goals, goal.id, reopenedAt);
    });
    if (!saved) throw new Error(`Savings goal ${goal.id} can't be reopened`);
    return undefined;
  }
  let outcome: GoalReopenResult | undefined;
  const result = await runUserDataTransaction(uid, (current) => {
    outcome = reopenGoalCancellingPurchase(current, {
      ledgerId: goal.ledgerId,
      goalId: goal.id,
      reopenedAt,
    });
    return outcome.ok ? outcome.data : undefined;
  });
  // A pass that found nothing stored never sets `outcome`: the snapshot
  // says whether the user's data was there when it committed.
  if (!result.committed || !result.snapshot.exists() || outcome?.ok !== true) {
    throw new Error(`Savings goal ${goal.id} can't be reopened`);
  }
  return outcome.cancelled;
}

/**
 * Makes a goal single- or multi-purchase. Refused for a goal that has
 * purchases becoming single-purchase (see `canSwitchGoalKind`).
 */
export async function setGoalKind(
  uid: string,
  goal: BudgetLedgerSavingsGoal,
  kind: SavingsGoalKind,
): Promise<void> {
  const saved = await changeLedgerGoals(uid, goal.ledgerId, (goals) => {
    const current = goals.find((g) => g.id === goal.id);
    if (current === undefined || !canSwitchGoalKind(current, kind)) {
      return undefined;
    }
    return goals.map((g) => (g.id === goal.id ? { ...g, kind } : g));
  });
  if (!saved) {
    throw new Error(`Savings goal ${goal.id} cannot become ${kind}`);
  }
}
