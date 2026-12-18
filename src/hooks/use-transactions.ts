"use client";

import { useRealtimeSubscription } from "@/hooks/use-realtime-subscription";
import {
  type BudgetLedgerTransaction,
  firebaseToBudgetLedgerTransaction,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";

const NO_TRANSACTIONS: BudgetLedgerTransaction[] = [];

export function useTransactions(uid: string, ledgerId: string) {
  const { data, isLoading, error } = useRealtimeSubscription(
    uid && ledgerId
      ? `users/${uid}/budgetLedgerTransactions/${ledgerId}`
      : undefined,
    (snapshot) =>
      snapshot.exists()
        ? parseCollection(
            `budgetLedgerTransactions/${ledgerId}`,
            snapshot.val(),
            (id, entry) =>
              firebaseToBudgetLedgerTransaction(id, ledgerId, entry),
          )
        : NO_TRANSACTIONS,
  );

  return { transactions: data ?? NO_TRANSACTIONS, isLoading, error };
}
