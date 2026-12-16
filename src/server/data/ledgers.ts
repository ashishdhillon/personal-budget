import { getAdminDatabase } from "@/lib/firebase/admin";
import {
  type BudgetLedger,
  budgetLedgerToFirebase,
  type FirebaseBudgetLedger,
  firebaseToBudgetLedger,
} from "@/lib/firebase/schema/budget-ledgers";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";
import {
  latestActivityByLedger,
  type LedgerActivity,
} from "@/lib/ledgers/activity";
import { calculateLedgerBalance } from "@/lib/reconciliation/ledger-balance";
import type { CreateLedgerInput, UpdateLedgerInput } from "@/lib/types";
import {
  listAllTransactions,
  listTransactions,
} from "@/server/data/transactions";

/**
 * Server-side ledger data access over the Firebase Admin SDK — the single layer
 * shared by the HTTP endpoints (UI) and the MCP tools (agents). Every function
 * is scoped to a `uid` derived once from a verified identity, so a caller can
 * only ever reach its own `users/${uid}/...` subtree. Future incremental
 * read-time schema migrations belong here, behind the `firebaseTo*` converters.
 */

function userRef(uid: string) {
  return getAdminDatabase().ref(`users/${uid}`);
}

/**
 * The stored ledger records alone, from one read of `budgetLedgers`. Callers
 * that also need transactions read them once themselves and combine the two,
 * so the transactions subtree is never read twice per request.
 */
export async function listLedgerRecords(uid: string): Promise<BudgetLedger[]> {
  const snapshot = await userRef(uid).child("budgetLedgers").get();
  if (!snapshot.exists()) {
    return [];
  }
  const data = snapshot.val() as Record<string, unknown>;
  return parseCollection(data, firebaseToBudgetLedger);
}

export interface LedgerSummary extends BudgetLedger {
  cashBalance: number;
  investmentBalance: number;
  /** The ledger's most recent transaction; absent when it has none. */
  lastActivity?: LedgerActivity;
}

/**
 * The user's ledgers, for listing, each with fields derived from its
 * transactions. Reads the ledger records and the transactions subtree once.
 */
export async function listLedgers(uid: string): Promise<LedgerSummary[]> {
  const [ledgers, transactions] = await Promise.all([
    listLedgerRecords(uid),
    listAllTransactions(uid),
  ]);
  const activity = latestActivityByLedger(transactions);
  const transactionsByLedger = Map.groupBy(transactions, (tx) => tx.ledgerId);
  return ledgers.map((ledger) => {
    const { cashBalance, investmentBalance } = calculateLedgerBalance({
      cashCap: ledger.cashCap,
      transactions: transactionsByLedger.get(ledger.id) ?? [],
    });
    const lastActivity = activity[ledger.id];
    return {
      ...ledger,
      cashBalance,
      investmentBalance,
      ...(lastActivity && { lastActivity }),
    };
  });
}

export async function getLedger(
  uid: string,
  id: string,
): Promise<BudgetLedger | undefined> {
  const snapshot = await userRef(uid).child(`budgetLedgers/${id}`).get();
  if (!snapshot.exists()) {
    return undefined;
  }
  return firebaseToBudgetLedger(id, snapshot.val() as FirebaseBudgetLedger);
}

export interface LedgerBalance {
  id: string;
  name: string;
  cashCap: number | undefined;
  cashBalance: number;
  investmentBalance: number;
}

export async function getLedgerBalance(
  uid: string,
  id: string,
): Promise<LedgerBalance | undefined> {
  const ledger = await getLedger(uid, id);
  if (!ledger) {
    return undefined;
  }
  const transactions = await listTransactions(uid, id);
  const { cashBalance, investmentBalance } = calculateLedgerBalance({
    cashCap: ledger.cashCap,
    transactions,
  });
  return {
    id: ledger.id,
    name: ledger.name,
    cashCap: ledger.cashCap,
    cashBalance,
    investmentBalance,
  };
}

export async function createLedger(
  uid: string,
  input: CreateLedgerInput,
): Promise<BudgetLedger> {
  const newRef = userRef(uid).child("budgetLedgers").push();
  if (!newRef.key) {
    throw new Error("Failed to generate ledger key");
  }
  await newRef.set(
    budgetLedgerToFirebase({ name: input.name, cashCap: input.cashCap }),
  );
  return { id: newRef.key, name: input.name, cashCap: input.cashCap };
}

export async function updateLedger(
  uid: string,
  id: string,
  input: UpdateLedgerInput,
): Promise<void> {
  const updates: Partial<FirebaseBudgetLedger> = {};
  if (input.name !== undefined) {
    updates.name = input.name;
  }
  if (input.cashCap !== undefined) {
    updates.cashCap = input.cashCap ?? null;
  }
  await userRef(uid).child(`budgetLedgers/${id}`).update(updates);
}

export async function deleteLedger(uid: string, id: string): Promise<void> {
  await userRef(uid).update({
    [`budgetLedgers/${id}`]: null,
    [`budgetLedgerTransactions/${id}`]: null,
    [`budgetLedgerSavingsGoals/${id}`]: null,
  });
}
