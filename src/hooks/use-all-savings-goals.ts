"use client";

import { useRealtimeSubscription } from "@/hooks/use-realtime-subscription";
import {
  parseCollection,
  storedCollection,
} from "@/lib/firebase/schema/parse-collection";
import {
  type BudgetLedgerSavingsGoal,
  firebaseToBudgetLedgerSavingsGoal,
} from "@/lib/firebase/schema/savings-goals";

const NO_GOALS: BudgetLedgerSavingsGoal[] = [];

export function useAllSavingsGoals(uid: string) {
  const { data, isLoading, error } = useRealtimeSubscription(
    uid ? `users/${uid}/budgetLedgerSavingsGoals` : undefined,
    (snapshot) =>
      snapshot.exists()
        ? Object.entries(
            storedCollection("budgetLedgerSavingsGoals", snapshot.val()),
          ).flatMap(([ledgerId, ledgerGoals]) =>
            parseCollection(
              `budgetLedgerSavingsGoals/${ledgerId}`,
              ledgerGoals,
              (id, entry) =>
                firebaseToBudgetLedgerSavingsGoal(id, ledgerId, entry),
            ),
          )
        : NO_GOALS,
  );

  return { goals: data ?? NO_GOALS, isLoading, error };
}
