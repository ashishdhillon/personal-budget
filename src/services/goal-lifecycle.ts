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
import { changeLedgerGoals } from "@/services/savings-goals";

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
 * Reopens a closed goal: it fills again from today (see `reopenGoalAmong`). Refused for a goal
 * that has reopened or gone meanwhile.
 */
export async function reopenGoal(
  uid: string,
  goal: BudgetLedgerSavingsGoal,
): Promise<void> {
  const saved = await changeLedgerGoals(uid, goal.ledgerId, (goals) =>
    reopenGoalAmong(goals, goal.id, todayCalendarDay()),
  );
  if (!saved) {
    throw new Error(`Savings goal ${goal.id} is no longer closed`);
  }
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
