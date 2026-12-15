import {
  get,
  getDatabase,
  push,
  ref,
  remove,
  runTransaction,
  set,
  update,
} from "firebase/database";

import { getClientApp } from "@/lib/firebase/client";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";
import {
  type BudgetLedgerSavingsGoal,
  budgetLedgerSavingsGoalToFirebase,
  type FirebaseBudgetLedgerSavingsGoal,
  firebaseToBudgetLedgerSavingsGoal,
  isGoalOpen,
} from "@/lib/firebase/schema/savings-goals";

function db() {
  return getDatabase(getClientApp());
}

function savingsGoalsRef(uid: string, ledgerId: string) {
  return ref(db(), `users/${uid}/budgetLedgerSavingsGoals/${ledgerId}`);
}

function savingsGoalRef(uid: string, ledgerId: string, id: string) {
  return ref(db(), `users/${uid}/budgetLedgerSavingsGoals/${ledgerId}/${id}`);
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

export async function createSavingsGoal(
  uid: string,
  ledgerId: string,
  data: Omit<BudgetLedgerSavingsGoal, "id" | "ledgerId">,
): Promise<BudgetLedgerSavingsGoal> {
  const newRef = push(savingsGoalsRef(uid, ledgerId));
  if (!newRef.key) {
    throw new Error("Failed to generate savings goal key");
  }
  await set(newRef, budgetLedgerSavingsGoalToFirebase(data));
  return { id: newRef.key, ledgerId, ...data };
}

export async function updateSavingsGoal(
  uid: string,
  ledgerId: string,
  id: string,
  data: Partial<Omit<BudgetLedgerSavingsGoal, "id" | "ledgerId" | "purchases">>,
): Promise<void> {
  const updates: Partial<FirebaseBudgetLedgerSavingsGoal> = {};
  if (data.name !== undefined) {
    updates.name = data.name;
  }
  if (data.targetAmount !== undefined) {
    updates.targetAmount = data.targetAmount;
  }
  if (data.fundedAmount !== undefined) {
    updates.fundedAmount = data.fundedAmount;
  }
  if (data.priority !== undefined) {
    updates.priority = data.priority;
  }
  await update(savingsGoalRef(uid, ledgerId, id), updates);
}

export async function deleteSavingsGoal(
  uid: string,
  ledgerId: string,
  id: string,
): Promise<void> {
  await remove(savingsGoalRef(uid, ledgerId, id));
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
 * to leave them untouched. A stored goal the app cannot read is left as it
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
      return {
        ...unreadable,
        ...Object.fromEntries(
          next.map((goal) => [goal.id, overStoredGoal(stored[goal.id], goal)]),
        ),
      };
    },
  );
  return result.committed && result.snapshot.exists();
}

/**
 * Deletes a goal, and closes up the priorities of the ledger's open goals.
 * Closed goals keep theirs, which no longer count.
 */
export async function deleteSavingsGoalAndReorder(
  uid: string,
  ledgerId: string,
  id: string,
): Promise<void> {
  await changeLedgerGoals(
    uid,
    ledgerId,
    (goals) => {
      const others = goals.filter((goal) => goal.id !== id);
      const open = others
        .filter(isGoalOpen)
        .sort((a, b) => a.priority - b.priority)
        .map((goal, index) => ({ ...goal, priority: index + 1 }));
      return [...others.filter((goal) => !isGoalOpen(goal)), ...open];
    },
    id,
  );
}
