import { getDatabase, push, ref, runTransaction } from "firebase/database";

import { todayCalendarDay } from "@/lib/calendar-day";
import { getClientApp } from "@/lib/firebase/client";
import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import {
  moveGoalWithFunding,
  type StoredUserData,
} from "@/lib/goal-move-with-funding";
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
 * `data.ledgerId` differs from its own. A moved goal goes last in the new
 * ledger's priorities and takes its unspent funding with it, as a transfer
 * out of the old ledger and in to the new one on the day of the move, all in
 * one write (`moveGoalWithFunding`); the old ledger keeps its history, and
 * the goals left behind close up. A goal with purchases can't move: their
 * expenses stay in its ledger.
 */
export async function editSavingsGoal(
  uid: string,
  goal: Pick<BudgetLedgerSavingsGoal, "id" | "ledgerId">,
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
  const movedAt = todayCalendarDay();
  const key = (path: string) => push(ref(db(), `users/${uid}/${path}`)).key;
  const tombstoneId = key(`budgetLedgerSavingsGoals/${goal.ledgerId}`);
  const transferOutId = key(`budgetLedgerTransactions/${goal.ledgerId}`);
  const transferInId = key(`budgetLedgerTransactions/${data.ledgerId}`);
  if (!tombstoneId || !transferOutId || !transferInId) {
    throw new Error("Failed to generate keys for the goal move");
  }
  let failure: "has-purchases" | "missing" | undefined;
  // One transaction over the user's data: the goal moves, and its funding
  // with it, all together or not at all. A purchase recorded meanwhile stops
  // the move.
  const result = await runTransaction(
    ref(db(), `users/${uid}`),
    (current: StoredUserData | null) => {
      // A null may only mean nothing is cached yet: write it back so
      // Firebase retries with what is stored.
      if (current === null) return current;
      const moved = moveGoalWithFunding(current, {
        goalId: goal.id,
        movedAt,
        tombstoneId,
        transferOutId,
        transferInId,
        now: new Date(),
        fromLedgerId: goal.ledgerId,
        toLedgerId: data.ledgerId,
        name: data.name,
        targetAmount: data.targetAmount,
      });
      failure = moved.ok ? undefined : moved.reason;
      return moved.ok ? moved.data : undefined;
    },
  );
  if (failure === "has-purchases") {
    throw new Error(`Savings goal ${goal.id} has purchases and can't move`);
  }
  if (!result.committed || failure === "missing" || !result.snapshot.exists()) {
    throw new Error(`Savings goal ${goal.id} no longer exists`);
  }
}
