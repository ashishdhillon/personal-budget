import {
  get,
  getDatabase,
  push,
  ref,
  runTransaction,
  update,
} from "firebase/database";

import { getClientApp } from "@/lib/firebase/client";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  type BudgetLedgerSavingsGoal,
  type FirebaseBudgetLedgerSavingsGoal,
  type FirebaseSavingsGoalPurchase,
  isGoalOpen,
} from "@/lib/firebase/schema/savings-goals";
import { closeGoalAmong } from "@/lib/goal-closing";
import { changeLedgerGoals } from "@/services/savings-goals";
import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from "@/services/transactions";

export interface PurchaseGoalInput {
  amount: number;
  date: Date;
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

/** The local calendar day of `date`, as `YYYY-MM-DD`. */
export function purchaseDay(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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
  const day = purchaseDay(data.date);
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
            date: day,
            transactionId: transaction.id,
          },
        ],
      };
      const withPurchase = goals.map((g) => (g.id === goal.id ? purchased : g));
      // A single-purchase goal closes on the day of its purchase.
      return purchased.kind === "single"
        ? closeGoalAmong(withPurchase, goal.id, day)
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

/** Paths, under the ledger's goals, of the purchases linked to a transaction. */
async function linkedPurchasePaths(
  uid: string,
  ledgerId: string,
  transactionId: string,
): Promise<string[]> {
  const snapshot = await get(goalsRef(uid, ledgerId));
  if (!snapshot.exists()) return [];
  const goals = snapshot.val() as Record<
    string,
    Partial<FirebaseBudgetLedgerSavingsGoal> | null
  >;
  return Object.entries(goals).flatMap(([goalId, goal]) =>
    Object.entries(goal?.purchases ?? {})
      .filter(([, purchase]) => purchase.transactionId === transactionId)
      .map(([purchaseId]) => `${goalId}/purchases/${purchaseId}`),
  );
}

/**
 * Saves an edited ledger transaction, and gives any goal purchase linked to
 * it the same amount and date.
 */
export async function updateTransactionAndGoalPurchase(
  uid: string,
  ledgerId: string,
  transactionId: string,
  data: Parameters<typeof updateTransaction>[3],
): Promise<void> {
  await updateTransaction(uid, ledgerId, transactionId, data);
  const paths = await linkedPurchasePaths(uid, ledgerId, transactionId);
  await Promise.all(
    paths.map((path) =>
      runTransaction(
        ref(db(), `users/${uid}/budgetLedgerSavingsGoals/${ledgerId}/${path}`),
        (current: FirebaseSavingsGoalPurchase | null) =>
          // Never recreate a purchase (or its goal) removed meanwhile. A null
          // may only mean nothing is cached yet: writing it back makes Firebase
          // retry with the stored purchase.
          current === null
            ? current
            : {
                ...current,
                amount: data.amount,
                date: purchaseDay(data.date),
              },
      ),
    ),
  );
}

/**
 * Deletes a ledger transaction together with any goal purchase linked to it,
 * in one atomic write.
 */
export async function deleteTransactionAndGoalPurchase(
  uid: string,
  ledgerId: string,
  transactionId: string,
): Promise<void> {
  const paths = await linkedPurchasePaths(uid, ledgerId, transactionId);
  // The transaction path mirrors `transactionRef` in ./transactions.
  await update(ref(db(), `users/${uid}`), {
    [`budgetLedgerTransactions/${ledgerId}/${transactionId}`]: null,
    ...Object.fromEntries(
      paths.map((path) => [
        `budgetLedgerSavingsGoals/${ledgerId}/${path}`,
        null,
      ]),
    ),
  });
}
