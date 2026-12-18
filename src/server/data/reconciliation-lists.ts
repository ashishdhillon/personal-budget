import { getAdminDatabase } from "@/lib/firebase/admin";
import {
  parseCollection,
  storedCollection,
} from "@/lib/firebase/schema/parse-collection";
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
  uid: string,
  collection: string,
  convert: (id: string, entry: unknown) => T,
): Promise<T[]> {
  const snapshot = await getAdminDatabase()
    .ref(`users/${uid}/${collection}`)
    .get();
  if (!snapshot.exists()) {
    return [];
  }
  return parseCollection(storedCollection(collection, snapshot.val()), convert);
}

export function listReconciliationAccounts(
  uid: string,
): Promise<ReconciliationAccount[]> {
  return listCollection(
    uid,
    "reconciliationAccounts",
    firebaseToReconciliationAccount,
  );
}

export function listReconciliationExpenses(
  uid: string,
): Promise<ReconciliationExpense[]> {
  return listCollection(
    uid,
    "reconciliationExpenses",
    firebaseToReconciliationExpense,
  );
}
