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
  savingsGoalPurchaseToFirebase,
} from "@/lib/firebase/schema/savings-goals";

import { deleteSavingsGoalAndReorder } from "./savings-goals";
import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from "./transactions";

export interface PurchaseGoalInput {
  amount: number;
  date: Date;
  /** A short label for the expense; the goal's name when blank. */
  description: string;
  /** Longer detail for the expense, left off when blank. */
  notes?: string;
  /** Close the goal with this purchase instead of keeping it open. */
  isFinalPurchase: boolean;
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
function purchaseDay(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function addPurchaseToGoal(
  uid: string,
  goal: BudgetLedgerSavingsGoal,
  purchase: {
    amount: number;
    date: string;
    transactionId: string;
  },
): Promise<void> {
  const purchaseId = push(goalRef(uid, goal.ledgerId, goal.id)).key;
  if (!purchaseId) {
    throw new Error("Failed to generate goal purchase key");
  }
  const result = await runTransaction(
    goalRef(uid, goal.ledgerId, goal.id),
    (current: FirebaseBudgetLedgerSavingsGoal | null) => {
      // Never write a purchase into a goal that is gone: it would leave a
      // partial record behind. A null may only mean nothing is cached yet, so
      // write it back and let Firebase retry with the stored goal.
      if (current === null) return current;
      return {
        ...current,
        purchases: {
          ...current.purchases,
          [purchaseId]: savingsGoalPurchaseToFirebase(purchase),
        },
      };
    },
  );
  if (!result.snapshot.exists()) {
    throw new Error(`Savings goal ${goal.id} no longer exists`);
  }
}

/**
 * Records a purchase towards a goal as an expense in the goal's ledger. A
 * final purchase closes the goal; any other keeps it open and adds the
 * purchase, linked to the expense, to the goal's purchases. The expense is
 * removed again if the goal cannot be updated.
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
    if (data.isFinalPurchase) {
      await deleteSavingsGoalAndReorder(uid, goal.ledgerId, goal.id);
    } else {
      await addPurchaseToGoal(uid, goal, {
        amount: data.amount,
        date: purchaseDay(data.date),
        transactionId: transaction.id,
      });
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

/** Closes a goal without recording another purchase. */
export async function completeGoal(
  uid: string,
  goal: BudgetLedgerSavingsGoal,
): Promise<void> {
  await deleteSavingsGoalAndReorder(uid, goal.ledgerId, goal.id);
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
