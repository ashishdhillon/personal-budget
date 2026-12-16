import { unlinkMissingCards } from "@/lib/credit-cards/available-cards";
import { getAdminDatabase } from "@/lib/firebase/admin";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";
import {
  firebaseToReconciliationAccount,
  type ReconciliationAccount,
} from "@/lib/firebase/schema/reconciliation-accounts";
import {
  firebaseToReconciliationExpense,
  type ReconciliationExpense,
} from "@/lib/firebase/schema/reconciliation-expenses";
import { listCreditCards } from "@/server/data/credit-cards";

/**
 * Server-side read of what a reconciliation is set up with, over the Firebase
 * Admin SDK. Scoped to a `uid` derived from a verified identity.
 */

export interface ReconciliationSetup {
  accounts: ReconciliationAccount[];
  cards: CreditCard[];
  expenses: ReconciliationExpense[];
}

async function listCollection<T>(
  uid: string,
  collection: string,
  convert: (id: string, entry: unknown) => T,
): Promise<T[]> {
  const snapshot = await getAdminDatabase()
    .ref(`users/${uid}/${collection}`)
    .get();
  return snapshot.exists()
    ? parseCollection(snapshot.val() as Record<string, unknown>, convert)
    : [];
}

/** The user's cash accounts, credit cards and expenses, as /reconcile uses them. */
export async function getReconciliationSetup(
  uid: string,
): Promise<ReconciliationSetup> {
  const [accounts, cards, expenses] = await Promise.all([
    listCollection(
      uid,
      "reconciliationAccounts",
      firebaseToReconciliationAccount,
    ),
    listCreditCards(uid),
    listCollection(
      uid,
      "reconciliationExpenses",
      firebaseToReconciliationExpense,
    ),
  ]);
  return { accounts, cards, expenses: unlinkMissingCards(expenses, cards) };
}
