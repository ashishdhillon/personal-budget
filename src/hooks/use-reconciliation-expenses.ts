"use client";

import { useLiveBackedQuery } from "@/hooks/use-live-backed-query";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";
import {
  firebaseToReconciliationExpense,
  type ReconciliationExpense,
} from "@/lib/firebase/schema/reconciliation-expenses";
import { getReconciliationExpenses } from "@/services/reconciliation-expenses";

const NO_EXPENSES: ReconciliationExpense[] = [];

export function useReconciliationExpenses(uid: string) {
  const { data, isLoading, error } = useLiveBackedQuery({
    load: getReconciliationExpenses,
    parse: (snapshot) =>
      snapshot.exists()
        ? parseCollection(
            "reconciliationExpenses",
            snapshot.val(),
            firebaseToReconciliationExpense,
          )
        : NO_EXPENSES,
    path: uid ? `users/${uid}/reconciliationExpenses` : undefined,
    queryKey: ["reconciliationExpenses", uid],
  });

  return { reconciliationExpenses: data ?? NO_EXPENSES, isLoading, error };
}
