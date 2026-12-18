"use client";

import { useRealtimeSubscription } from "@/hooks/use-realtime-subscription";
import {
  type BudgetLedgerTransaction,
  firebaseToBudgetLedgerTransaction,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  parseCollection,
  storedCollection,
} from "@/lib/firebase/schema/parse-collection";

const NO_TRANSACTIONS: BudgetLedgerTransaction[] = [];

/** Every transaction across all of the user's ledgers, kept live. */
export function useAllTransactions(uid: string) {
  const { data, isLoading, error } = useRealtimeSubscription(
    uid ? `users/${uid}/budgetLedgerTransactions` : undefined,
    (snapshot) =>
      snapshot.exists()
        ? Object.entries(
            storedCollection("budgetLedgerTransactions", snapshot.val()),
          ).flatMap(([ledgerId, entries]) =>
            parseCollection(
              `budgetLedgerTransactions/${ledgerId}`,
              entries,
              (id, entry) =>
                firebaseToBudgetLedgerTransaction(id, ledgerId, entry),
            ),
          )
        : NO_TRANSACTIONS,
  );

  return { transactions: data ?? NO_TRANSACTIONS, isLoading, error };
}
