import type { CalendarDay } from "@/lib/calendar-day";
import { readOrReport } from "@/lib/firebase/read-or-report";
import {
  type BudgetLedgerSavingsGoal,
  budgetLedgerSavingsGoalToFirebase,
  firebaseToBudgetLedgerSavingsGoal,
  isGoalDeleted,
} from "@/lib/firebase/schema/savings-goals";
import { withSettingsRecorded } from "@/lib/goal-settings";

/** Every goal of one ledger, as stored: goal id → goal. */
export type StoredLedgerGoals = Record<string, unknown>;

/**
 * Given every goal of a ledger that is not deleted, returns them all as they
 * should be, or `undefined` to leave them.
 */
export type LedgerGoalsChange = (
  goals: BudgetLedgerSavingsGoal[],
) => BudgetLedgerSavingsGoal[] | undefined;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * A goal as `goal` says, over what was stored for it, so fields this version
 * of the app does not know are kept. The optional fields the app owns are
 * taken from `goal` alone, so clearing one (reopening clears `closedAt`)
 * removes it.
 */
function overStoredGoal(
  stored: unknown,
  goal: BudgetLedgerSavingsGoal,
): Record<string, unknown> {
  const written = budgetLedgerSavingsGoalToFirebase(goal);
  const base: Record<string, unknown> = isRecord(stored) ? { ...stored } : {};
  const priorPurchases = isRecord(base["purchases"]) ? base["purchases"] : {};
  delete base["arrivalTransferId"];
  delete base["closedAt"];
  delete base["closedPeriods"];
  delete base["deletedAt"];
  delete base["movedGoalId"];
  delete base["priorSettings"];
  // Funding is derived now; drop what older versions stored.
  delete base["fundedAmount"];
  delete base["purchases"];
  return {
    ...base,
    ...written,
    ...(written.purchases !== undefined
      ? {
          purchases: Object.fromEntries(
            Object.entries(written.purchases).map(([id, purchase]) => [
              id,
              {
                ...(isRecord(priorPurchases[id]) ? priorPurchases[id] : {}),
                ...purchase,
              },
            ]),
          ),
        }
      : {}),
  };
}

/**
 * A ledger's stored goals rewritten by `change`, which gets every goal the
 * app can read that is not deleted, and returns them all as they should be,
 * or `undefined` to leave them untouched. A changed target or priority
 * applies from `today` on: the settings it replaces are kept for the days
 * before (`withSettingsRecorded`). A deleted goal is kept, hidden, for its
 * ledger's history (`isGoalDeleted`), so no change can touch it: it is never
 * given to `change` and is written back as stored, as is a stored goal the
 * app cannot read. `removedId` names a goal being removed: one the app
 * cannot read is removed outright, and one already deleted declines the
 * rewrite.
 *
 * @returns The ledger's goals to store, or `undefined` when `change` declined
 *   or `removedId` was already deleted.
 */
export function rewriteLedgerGoals(
  stored: StoredLedgerGoals,
  ledgerId: string,
  change: LedgerGoalsChange,
  today: CalendarDay,
  removedId?: string,
): StoredLedgerGoals | undefined {
  const goals: BudgetLedgerSavingsGoal[] = [];
  const untouched: StoredLedgerGoals = {};
  for (const [goalId, entry] of Object.entries(stored)) {
    const goal = readOrReport(goalId, () =>
      firebaseToBudgetLedgerSavingsGoal(goalId, ledgerId, entry),
    );
    if (goal === undefined) {
      if (goalId !== removedId) untouched[goalId] = entry;
    } else if (!isGoalDeleted(goal)) {
      goals.push(goal);
    } else if (goalId === removedId) {
      return undefined;
    } else {
      untouched[goalId] = entry;
    }
  }
  const next = change(goals);
  if (next === undefined) return undefined;
  const before = new Map(goals.map((goal) => [goal.id, goal]));
  return {
    ...untouched,
    ...Object.fromEntries(
      next.map((goal) => [
        goal.id,
        overStoredGoal(
          stored[goal.id],
          withSettingsRecorded(before.get(goal.id), goal, today),
        ),
      ]),
    ),
  };
}
