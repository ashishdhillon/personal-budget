import { get, getDatabase, push, ref, runTransaction } from "firebase/database";
import { z } from "zod";

import { type CalendarDay, todayCalendarDay } from "@/lib/calendar-day";
import { getClientApp } from "@/lib/firebase/client";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import { storedCollection } from "@/lib/firebase/schema/parse-collection";
import {
  type BudgetLedgerSavingsGoal,
  type FirebaseBudgetLedgerSavingsGoal,
  isGoalOpen,
} from "@/lib/firebase/schema/savings-goals";
import { closeGoalAmong, purchaseClosingDay } from "@/lib/goal-closing";
import {
  type ClosedGoalPurchaseDelete,
  deleteTransactionCancellingPurchase,
} from "@/lib/transaction-delete";
import { changeLedgerGoals } from "@/services/savings-goals";
import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from "@/services/transactions";
import { runUserDataTransaction } from "@/services/user-data-transaction";

export interface PurchaseGoalInput {
  amount: number;
  /** The picked calendar day, as `YYYY-MM-DD`. */
  date: CalendarDay;
  /** A short label for the expense; the goal's name when blank. */
  description: string;
  /** Longer detail for the expense, left off when blank. */
  notes?: string;
}

function db() {
  return getDatabase(getClientApp());
}

function goalsRef(uid: string, ledgerId: string) {
  return ref(db(), `users/${uid}/budgetLedgerSavingsGoals/${ledgerId}`);
}

function goalRef(uid: string, ledgerId: string, goalId: string) {
  return ref(
    db(),
    `users/${uid}/budgetLedgerSavingsGoals/${ledgerId}/${goalId}`,
  );
}

/**
 * Records a purchase towards a goal as an expense in the goal's ledger, and
 * adds it, linked to the expense, to the goal's purchases. A single-purchase
 * goal then closes (see `closeGoalAmong`); a multi-purchase goal stays open.
 * The expense is removed again if the goal cannot be updated, including when
 * it has closed or gone meanwhile.
 */
export async function purchaseGoal(
  uid: string,
  goal: BudgetLedgerSavingsGoal,
  data: PurchaseGoalInput,
): Promise<void> {
  const description =
    data.description.trim() !== "" ? data.description.trim() : goal.name;
  const transaction = await createTransaction(uid, goal.ledgerId, {
    type: BudgetLedgerTransactionType.Expense,
    date: data.date,
    amount: data.amount,
    description,
    goalId: goal.id,
    ...(data.notes !== undefined && data.notes.trim() !== ""
      ? { notes: data.notes.trim() }
      : {}),
  });
  try {
    const purchaseId = push(goalRef(uid, goal.ledgerId, goal.id)).key;
    if (!purchaseId) {
      throw new Error("Failed to generate goal purchase key");
    }
    const saved = await changeLedgerGoals(uid, goal.ledgerId, (goals) => {
      const current = goals.find((g) => g.id === goal.id);
      if (current === undefined || !isGoalOpen(current)) return undefined;
      const purchased: BudgetLedgerSavingsGoal = {
        ...current,
        purchases: [
          ...current.purchases,
          {
            id: purchaseId,
            amount: data.amount,
            date: data.date,
            transactionId: transaction.id,
          },
        ],
      };
      const withPurchase = goals.map((g) => (g.id === goal.id ? purchased : g));
      // A single-purchase goal closes on the day of its purchase.
      return purchased.kind === "single"
        ? closeGoalAmong(withPurchase, goal.id, data.date)
        : withPurchase;
    });
    if (!saved) {
      throw new Error(`Savings goal ${goal.id} is no longer open`);
    }
  } catch (err) {
    let rollbackErr: unknown;
    try {
      await deleteTransaction(uid, goal.ledgerId, transaction.id);
    } catch (e) {
      rollbackErr = e;
    }
    if (rollbackErr !== undefined) {
      throw new AggregateError(
        [err, rollbackErr],
        "Goal update failed and transaction rollback also failed",
        { cause: err },
      );
    }
    throw err;
  }
}

interface LinkedPurchase {
  goalId: string;
  purchaseId: string;
}

// All that finding a linked purchase needs, so one in a goal that is unreadable
// for another reason still follows its transaction.
const StoredPurchasesSchema = z.object({
  purchases: z.record(z.string(), z.unknown()),
});
const LinkedPurchaseSchema = z.object({ transactionId: z.string() });

/** The goal purchases, in the ledger's goals, linked to a transaction. */
async function linkedPurchases(
  uid: string,
  ledgerId: string,
  transactionId: string,
): Promise<LinkedPurchase[]> {
  const snapshot = await get(goalsRef(uid, ledgerId));
  if (!snapshot.exists()) return [];
  const goals = storedCollection(
    `budgetLedgerSavingsGoals/${ledgerId}`,
    snapshot.val(),
  );
  return Object.entries(goals).flatMap(([goalId, goal]) =>
    Object.entries(StoredPurchasesSchema.safeParse(goal).data?.purchases ?? {})
      .filter(
        ([, purchase]) =>
          LinkedPurchaseSchema.safeParse(purchase).data?.transactionId ===
          transactionId,
      )
      .map(([purchaseId]) => ({ goalId, purchaseId })),
  );
}

/**
 * Saves an edited ledger transaction, and gives any goal purchase linked to
 * it the same amount and date. A single-purchase goal that closed on its
 * purchase keeps closing on that purchase's day (`purchaseClosingDay`): goal
 * funding replays by date, and a stale closing day would give the goal's
 * funding away before (or after) the purchase it was for.
 */
export async function updateTransactionAndGoalPurchase(
  uid: string,
  ledgerId: string,
  transactionId: string,
  data: Parameters<typeof updateTransaction>[3],
): Promise<void> {
  await updateTransaction(uid, ledgerId, transactionId, data);
  const linked = await linkedPurchases(uid, ledgerId, transactionId);
  await Promise.all(
    linked.map(({ goalId, purchaseId }) =>
      runTransaction(
        goalRef(uid, ledgerId, goalId),
        (current: Partial<FirebaseBudgetLedgerSavingsGoal> | null) => {
          // A null may only mean nothing is cached yet: writing it back makes
          // Firebase retry with the stored goal.
          if (current === null) return current;
          const purchase = current.purchases?.[purchaseId];
          // Never recreate a purchase removed meanwhile.
          if (purchase === undefined) return undefined;
          const closingDay = purchaseClosingDay(current, purchaseId, data.date);
          return {
            ...current,
            purchases: {
              ...current.purchases,
              [purchaseId]: {
                ...purchase,
                amount: data.amount,
                date: data.date,
              },
            },
            ...(closingDay !== undefined ? { closedAt: closingDay } : {}),
          };
        },
      ),
    ),
  );
}

/**
 * Deletes a ledger transaction together with any goal purchase linked to it,
 * in one atomic write. A closed goal whose purchase it is is reopened, kept
 * closed or deleted with it, as `closedGoal` says
 * (`deleteTransactionCancellingPurchase`).
 */
export async function deleteTransactionAndGoalPurchase(
  uid: string,
  ledgerId: string,
  transactionId: string,
  closedGoal?: ClosedGoalPurchaseDelete,
): Promise<void> {
  const linked = await linkedPurchases(uid, ledgerId, transactionId);
  if (linked.length === 0) {
    await deleteTransaction(uid, ledgerId, transactionId);
    return;
  }
  const deletedOn = todayCalendarDay();
  const result = await runUserDataTransaction(uid, (current) =>
    deleteTransactionCancellingPurchase(current, {
      ledgerId,
      transactionId,
      deletedOn,
      closedGoal,
    }),
  );
  if (!result.committed) {
    throw new Error("Failed to delete transaction");
  }
}
