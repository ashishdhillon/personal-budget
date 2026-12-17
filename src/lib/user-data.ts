import type { StoredGoalsByLedger } from "@/lib/goal-move";

/** Every ledger's transactions, as stored: ledger id → transaction id → transaction. */
export type StoredTransactionsByLedger = Record<
  string,
  Record<string, unknown> | undefined
>;

/**
 * A user's stored data, `users/${uid}`, as a change over several of its
 * collections reads and writes it (`runUserDataTransaction`). Only the
 * collections such changes rewrite are typed; the rest are kept as they are
 * stored, so a change spreads what it was given rather than building a new
 * object, which would drop them.
 */
export interface StoredUserData {
  [collection: string]: unknown;
  budgetLedgerSavingsGoals?: StoredGoalsByLedger;
  budgetLedgerTransactions?: StoredTransactionsByLedger;
}
