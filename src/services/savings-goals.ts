import {
  get,
  getDatabase,
  push,
  ref,
  runTransaction,
  set,
} from "firebase/database";

import { todayCalendarDay } from "@/lib/calendar-day";
import { getClientApp } from "@/lib/firebase/client";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";
import {
  type BudgetLedgerSavingsGoal,
  budgetLedgerSavingsGoalToFirebase,
  firebaseToBudgetLedgerSavingsGoal,
  isGoalDeleted,
  isGoalOpen,
} from "@/lib/firebase/schema/savings-goals";
import { withSettingsRecorded } from "@/lib/goal-settings";

function db() {
  return getDatabase(getClientApp());
}

function savingsGoalsRef(uid: string, ledgerId: string) {
  return ref(db(), `users/${uid}/budgetLedgerSavingsGoals/${ledgerId}`);
}

export async function getSavingsGoals(
  uid: string,
  ledgerId: string,
): Promise<BudgetLedgerSavingsGoal[]> {
  const snapshot = await get(savingsGoalsRef(uid, ledgerId));
  if (!snapshot.exists()) {
    return [];
  }
  const data = snapshot.val() as Record<string, unknown>;
  return parseCollection(data, (id, entry) =>
    firebaseToBudgetLedgerSavingsGoal(id, ledgerId, entry),
  );
}

/** Creates a goal that takes funding from today on (see `isGoalOpenOn`). */
export async function createSavingsGoal(
  uid: string,
  ledgerId: string,
  data: Omit<
    BudgetLedgerSavingsGoal,
    "closedPeriods" | "createdAt" | "id" | "ledgerId"
  >,
): Promise<BudgetLedgerSavingsGoal> {
  const newRef = push(savingsGoalsRef(uid, ledgerId));
  if (!newRef.key) {
    throw new Error("Failed to generate savings goal key");
  }
  const goal = { ...data, closedPeriods: [], createdAt: todayCalendarDay() };
  await set(newRef, budgetLedgerSavingsGoalToFirebase(goal));
  return { id: newRef.key, ledgerId, ...goal };
}

/**
 * Changes a goal's name, target or priority. A new target or priority applies
 * from today on (see `changeLedgerGoals`). Refused for a goal deleted or moved
 * away meanwhile: a deleted goal is kept, hidden, for its ledger's history,
 * and takes no edits once deleted.
 */
export async function updateSavingsGoal(
  uid: string,
  ledgerId: string,
  id: string,
  data: Partial<
    Pick<BudgetLedgerSavingsGoal, "name" | "priority" | "targetAmount">
  >,
): Promise<void> {
  const saved = await changeLedgerGoals(uid, ledgerId, (goals) =>
    goals.some((goal) => goal.id === id && !isGoalDeleted(goal))
      ? goals.map((goal) => (goal.id === id ? { ...goal, ...data } : goal))
      : undefined,
  );
  if (!saved) throw new Error(`Savings goal ${id} no longer exists`);
}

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
 * Rewrites a ledger's goals in one transaction: `change` gets every goal of
 * the ledger as stored and returns them all as they should be, or `undefined`
 * to leave them untouched. A changed target or priority applies from today
 * on: the settings it replaces are kept for the days before
 * (`withSettingsRecorded`). A stored goal the app cannot read is left as it
 * is, and never given to `change`, unless it is `removedId`.
 *
 * @returns Whether a change was saved: false when `change` declined, or when
 *   the ledger has no goals.
 */
export async function changeLedgerGoals(
  uid: string,
  ledgerId: string,
  change: (
    goals: BudgetLedgerSavingsGoal[],
  ) => BudgetLedgerSavingsGoal[] | undefined,
  removedId?: string,
): Promise<boolean> {
  const result = await runTransaction(
    savingsGoalsRef(uid, ledgerId),
    (current) => {
      // A null may only mean nothing is cached yet: writing it back makes
      // Firebase retry with the stored goals.
      if (current === null) return current;
      const stored = current as Record<string, unknown>;
      const goals: BudgetLedgerSavingsGoal[] = [];
      const unreadable: Record<string, unknown> = {};
      for (const [goalId, entry] of Object.entries(stored)) {
        try {
          goals.push(
            firebaseToBudgetLedgerSavingsGoal(goalId, ledgerId, entry),
          );
        } catch {
          if (goalId !== removedId) unreadable[goalId] = entry;
        }
      }
      const next = change(goals);
      if (next === undefined) return undefined;
      const before = new Map(goals.map((goal) => [goal.id, goal]));
      const today = todayCalendarDay();
      return {
        ...unreadable,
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
    },
  );
  return result.committed && result.snapshot.exists();
}

/**
 * Deletes a goal, and closes up the priorities of the ledger's open goals.
 * The goal is kept, hidden, as of today (`deletedAt`): it closes today if it
 * was open, so its unspent funding goes to the open goals from today on and
 * its purchases stay its own. Funding before today is untouched. A stored
 * goal the app can't read is removed outright.
 */
export async function deleteSavingsGoalAndReorder(
  uid: string,
  ledgerId: string,
  id: string,
): Promise<void> {
  const today = todayCalendarDay();
  await changeLedgerGoals(
    uid,
    ledgerId,
    (goals) => {
      const others = goals.filter((goal) => goal.id !== id);
      const deleted = goals
        .filter((goal) => goal.id === id)
        .map((goal) => ({
          ...goal,
          closedAt: goal.closedAt ?? today,
          deletedAt: today,
        }));
      const open = others
        .filter(isGoalOpen)
        .sort((a, b) => a.priority - b.priority)
        .map((goal, index) => ({ ...goal, priority: index + 1 }));
      return [
        ...others.filter((goal) => !isGoalOpen(goal)),
        ...deleted,
        ...open,
      ];
    },
    id,
  );
}
