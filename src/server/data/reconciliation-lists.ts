import { getAdminDatabase } from "@/lib/firebase/admin";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";
import {
  firebaseToReconciliationAccount,
  type ReconciliationAccount,
} from "@/lib/firebase/schema/reconciliation-accounts";
import {
  firebaseToReconciliationExpense,
  type ReconciliationExpense,
} from "@/lib/firebase/schema/reconciliation-expenses";

/**
 * Server-side reconciliation account and expense reads over the Firebase Admin
 * SDK — the shared layer HTTP endpoints and, later, MCP tools call. Scoped to a `uid`
 * derived once from a verified identity, so a caller only ever reaches its own
 * subtree.
 */

async function listCollection<T>(
  path: string,
  convert: (id: string, entry: unknown) => T,
): Promise<T[]> {
  const snapshot = await getAdminDatabase().ref(path).get();
  if (!snapshot.exists()) {
    return [];
  }
  return parseCollection(snapshot.val() as Record<string, unknown>, convert);
}

export function listReconciliationAccounts(
  uid: string,
): Promise<ReconciliationAccount[]> {
  return listCollection(
    `users/${uid}/reconciliationAccounts`,
    firebaseToReconciliationAccount,
  );
}

export function listReconciliationExpenses(
  uid: string,
): Promise<ReconciliationExpense[]> {
  return listCollection(
    `users/${uid}/reconciliationExpenses`,
    firebaseToReconciliationExpense,
  );
}
