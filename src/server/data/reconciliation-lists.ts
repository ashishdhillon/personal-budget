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

async function readStored(uid: string, collection: string): Promise<unknown> {
  const snapshot = await getAdminDatabase()
    .ref(`users/${uid}/${collection}`)
    .get();
  return snapshot.exists() ? snapshot.val() : undefined;
}

export async function listReconciliationAccounts(
  uid: string,
): Promise<ReconciliationAccount[]> {
  const path = "reconciliationAccounts";
  return parseCollection(
    path,
    await readStored(uid, path),
    firebaseToReconciliationAccount,
  );
}

export async function listReconciliationExpenses(
  uid: string,
): Promise<ReconciliationExpense[]> {
  const path = "reconciliationExpenses";
  return parseCollection(
    path,
    await readStored(uid, path),
    firebaseToReconciliationExpense,
  );
}
