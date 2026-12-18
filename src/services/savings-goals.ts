import { get, getDatabase, push, ref, runTransaction } from "firebase/database";

import { todayCalendarDay } from "@/lib/calendar-day";
import { getClientApp } from "@/lib/firebase/client";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";
import {
  type BudgetLedgerSavingsGoal,
  budgetLedgerSavingsGoalToFirebase,
  type FirebaseBudgetLedgerSavingsGoal,
  firebaseToBudgetLedgerSavingsGoal,
  isGoalOpen,
} from "@/lib/firebase/schema/savings-goals";
import {
  type LedgerGoalsChange,
  rewriteLedgerGoals,
  type StoredLedgerGoals,
} from "@/lib/goal-ledger-rewrite";
import { nextOpenPriority } from "@/lib/goal-move";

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
  return parseCollection(
    `budgetLedgerSavingsGoals/${ledgerId}`,
    snapshot.val(),
    (id, entry) => firebaseToBudgetLedgerSavingsGoal(id, ledgerId, entry),
  );
}

/**
 * Creates a goal that takes funding from today on (see `isGoalOpenOn`), last
 * among its ledger's open goals. Its priority is worked out from the goals
 * stored, in the same transaction that adds it, never from a copy that may
 * not have loaded yet.
 */
export async function createSavingsGoal(
  uid: string,
  ledgerId: string,
  data: Omit<
    BudgetLedgerSavingsGoal,
    "closedPeriods" | "createdAt" | "id" | "ledgerId" | "priority"
  >,
): Promise<BudgetLedgerSavingsGoal> {
  const goalsRef = savingsGoalsRef(uid, ledgerId);
  const id = push(goalsRef).key;
  if (!id) {
    throw new Error("Failed to generate savings goal key");
  }
  const created = { ...data, closedPeriods: [], createdAt: todayCalendarDay() };
  let goal: BudgetLedgerSavingsGoal | undefined;
  const result = await runTransaction(
    goalsRef,
    (current: Record<string, FirebaseBudgetLedgerSavingsGoal> | null) => {
      // A null is an empty ledger, or nothing cached yet; if goals are
      // stored, Firebase retries with them.
      const stored = current ?? {};
      goal = { ...created, id, ledgerId, priority: nextOpenPriority(stored) };
      return { ...stored, [id]: budgetLedgerSavingsGoalToFirebase(goal) };
    },
    // Not applied locally: a first pass on an empty cache would briefly show
    // the ledger with only the new goal.
    { applyLocally: false },
  );
  if (!result.committed || goal === undefined) {
    throw new Error("Failed to save savings goal");
  }
  return goal;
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
    goals.some((goal) => goal.id === id)
      ? goals.map((goal) => (goal.id === id ? { ...goal, ...data } : goal))
      : undefined,
  );
  if (!saved) throw new Error(`Savings goal ${id} no longer exists`);
}

/**
 * Swaps two goals' priorities in one transaction, from today on (see
 * `changeLedgerGoals`), so a reorder never half-saves. Refused, writing
 * nothing, when either goal is missing, closed or deleted.
 */
export async function swapSavingsGoalPriorities(
  uid: string,
  ledgerId: string,
  goalId: string,
  otherId: string,
): Promise<void> {
  const saved = await changeLedgerGoals(uid, ledgerId, (goals) => {
    // A goal closed meanwhile no longer holds a priority among the open ones.
    const open = goals.filter(isGoalOpen);
    const goal = open.find((g) => g.id === goalId);
    const other = open.find((g) => g.id === otherId);
    if (goal === undefined || other === undefined) return undefined;
    return goals.map((g) =>
      g.id === goalId
        ? { ...g, priority: other.priority }
        : g.id === otherId
          ? { ...g, priority: goal.priority }
          : g,
    );
  });
  if (!saved) {
    throw new Error(`Savings goals ${goalId} and ${otherId} can't be swapped`);
  }
}

/**
 * Rewrites a ledger's goals in one transaction (`rewriteLedgerGoals`):
 * `change` gets every goal of the ledger that is not deleted, as stored, and
 * returns them all as they should be, or `undefined` to leave them
 * untouched. A changed target or priority applies from today on. Deleted
 * goals and stored goals the app cannot read are left as they are, and never
 * given to `change`; an unreadable `removedId` is removed, and a deleted one
 * declines.
 *
 * @returns Whether a change was saved: false when `change` declined, when
 *   `removedId` was already deleted, or when the ledger has no goals.
 */
export async function changeLedgerGoals(
  uid: string,
  ledgerId: string,
  change: LedgerGoalsChange,
  removedId?: string,
): Promise<boolean> {
  // Whether the pass that committed rewrote the goals. One that found
  // nothing stored commits only to hand the null back; one that rewrote
  // them to nothing, removing the last, leaves no snapshot.
  const committedPass = { rewrote: false };
  const result = await runTransaction(
    savingsGoalsRef(uid, ledgerId),
    (current: StoredLedgerGoals | null) => {
      committedPass.rewrote = current !== null;
      // A null may only mean nothing is cached yet: writing it back makes
      // Firebase retry with the stored goals.
      return current === null
        ? current
        : rewriteLedgerGoals(
            current,
            ledgerId,
            change,
            todayCalendarDay(),
            removedId,
          );
    },
  );
  return (
    result.committed && (committedPass.rewrote || result.snapshot.exists())
  );
}

/**
 * Deletes a goal, and closes up the priorities of the ledger's open goals.
 * The goal is kept, hidden, as of today (`deletedAt`): it closes today if it
 * was open, so its unspent funding goes to the open goals from today on and
 * its purchases stay its own. Funding before today is untouched. A stored
 * goal the app can't read is removed outright. Refused for a goal deleted
 * already, so its deletion keeps its day.
 */
export async function deleteSavingsGoalAndReorder(
  uid: string,
  ledgerId: string,
  id: string,
): Promise<void> {
  const today = todayCalendarDay();
  const saved = await changeLedgerGoals(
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
  if (!saved) throw new Error(`Savings goal ${id} no longer exists`);
}
