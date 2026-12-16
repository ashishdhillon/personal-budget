import { getDatabase, ref, runTransaction } from "firebase/database";

import { getClientApp } from "@/lib/firebase/client";
import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { moveGoal, type StoredGoalsByLedger } from "@/lib/goal-move";
import { changeLedgerGoals } from "@/services/savings-goals";

function db() {
  return getDatabase(getClientApp());
}

export interface EditSavingsGoalInput {
  name: string;
  targetAmount: number;
  /** The ledger the goal belongs to; a different one moves the goal there. */
  ledgerId: string;
}

/**
 * Saves a goal's name and target, and moves it to another ledger when
 * `data.ledgerId` differs from its own. A moved goal keeps its funding and
 * goes last in the new ledger's priorities; the goals left behind close up.
 * A goal with purchases can't move: their expenses stay in its ledger.
 */
export async function editSavingsGoal(
  uid: string,
  goal: BudgetLedgerSavingsGoal,
  data: EditSavingsGoalInput,
): Promise<void> {
  if (data.ledgerId === goal.ledgerId) {
    // A transaction, not a plain update: a goal deleted or moved meanwhile
    // must not come back as a half-written stub.
    const saved = await changeLedgerGoals(uid, goal.ledgerId, (goals) =>
      goals.some((g) => g.id === goal.id)
        ? goals.map((g) =>
            g.id === goal.id
              ? { ...g, name: data.name, targetAmount: data.targetAmount }
              : g,
          )
        : undefined,
    );
    if (!saved) throw new Error(`Savings goal ${goal.id} no longer exists`);
    return;
  }
  let failure: "has-purchases" | "missing" | undefined;
  // One transaction over every ledger's goals: the goal is never in both
  // ledgers or neither, and a purchase recorded meanwhile stops the move.
  const result = await runTransaction(
    ref(db(), `users/${uid}/budgetLedgerSavingsGoals`),
    (current: StoredGoalsByLedger | null) => {
      // A null may only mean nothing is cached yet: write it back so Firebase
      // retries with what is stored.
      if (current === null) return current;
      const moved = moveGoal(current, {
        goalId: goal.id,
        fromLedgerId: goal.ledgerId,
        toLedgerId: data.ledgerId,
        name: data.name,
        targetAmount: data.targetAmount,
      });
      failure = moved.ok ? undefined : moved.reason;
      return moved.ok ? moved.goals : undefined;
    },
  );
  if (failure === "has-purchases") {
    throw new Error(`Savings goal ${goal.id} has purchases and can't move`);
  }
  if (!result.committed || failure === "missing" || !result.snapshot.exists()) {
    throw new Error(`Savings goal ${goal.id} no longer exists`);
  }
}
