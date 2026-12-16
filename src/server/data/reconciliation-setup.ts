import { unlinkMissingCards } from "@/lib/credit-cards/available-cards";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import type { ReconciliationAccount } from "@/lib/firebase/schema/reconciliation-accounts";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import { listCreditCards } from "@/server/data/credit-cards";
import {
  listReconciliationAccounts,
  listReconciliationExpenses,
} from "@/server/data/reconciliation-lists";

/**
 * Server-side read of what a reconciliation is set up with, over the Firebase
 * Admin SDK. Scoped to a `uid` derived from a verified identity.
 */

export interface ReconciliationSetup {
  accounts: ReconciliationAccount[];
  cards: CreditCard[];
  expenses: ReconciliationExpense[];
}

/** The user's cash accounts, credit cards and expenses, as /reconcile uses them. */
export async function getReconciliationSetup(
  uid: string,
): Promise<ReconciliationSetup> {
  const [accounts, cards, expenses] = await Promise.all([
    listReconciliationAccounts(uid),
    listCreditCards(uid),
    listReconciliationExpenses(uid),
  ]);
  return { accounts, cards, expenses: unlinkMissingCards(expenses, cards) };
}
