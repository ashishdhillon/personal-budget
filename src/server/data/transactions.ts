import { getAdminDatabase } from "@/lib/firebase/admin";
import {
  type BudgetLedgerTransaction,
  firebaseToBudgetLedgerTransaction,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";
import { reportUnreadableRecord } from "@/lib/firebase/unreadable-records";

/**
 * Server-side transaction reads over the Firebase Admin SDK — the shared layer
 * MCP tools (and, later, HTTP endpoints) call. Scoped to a `uid` derived once
 * from a verified identity, so a caller only ever reaches its own subtree.
 */

function ledgerTxRef(uid: string, ledgerId: string) {
  return getAdminDatabase().ref(
    `users/${uid}/budgetLedgerTransactions/${ledgerId}`,
  );
}

export async function listTransactions(
  uid: string,
  ledgerId: string,
): Promise<BudgetLedgerTransaction[]> {
  const snapshot = await ledgerTxRef(uid, ledgerId).get();
  if (!snapshot.exists()) {
    return [];
  }
  const data = snapshot.val() as Record<string, unknown>;
  return parseCollection(data, (id, entry) =>
    firebaseToBudgetLedgerTransaction(id, ledgerId, entry),
  );
}

/**
 * Every transaction across all of the user's ledgers, from one read of
 * `budgetLedgerTransactions`. Malformed records are skipped and reported, as
 * are ledger nodes that are not objects.
 */
export async function listAllTransactions(
  uid: string,
): Promise<BudgetLedgerTransaction[]> {
  const snapshot = await getAdminDatabase()
    .ref(`users/${uid}/budgetLedgerTransactions`)
    .get();
  if (!snapshot.exists()) {
    return [];
  }
  const data = snapshot.val() as Record<string, unknown>;
  return Object.entries(data).flatMap(([ledgerId, entries]) => {
    if (entries === null || typeof entries !== "object") {
      reportUnreadableRecord(
        `budgetLedgerTransactions/${ledgerId}`,
        new Error("Expected a collection of transactions"),
      );
      return [];
    }
    return parseCollection(entries as Record<string, unknown>, (id, entry) =>
      firebaseToBudgetLedgerTransaction(id, ledgerId, entry),
    );
  });
}

export async function getTransaction(
  uid: string,
  ledgerId: string,
  id: string,
): Promise<BudgetLedgerTransaction | undefined> {
  const snapshot = await ledgerTxRef(uid, ledgerId).child(id).get();
  if (!snapshot.exists()) {
    return undefined;
  }
  return firebaseToBudgetLedgerTransaction(id, ledgerId, snapshot.val());
}
