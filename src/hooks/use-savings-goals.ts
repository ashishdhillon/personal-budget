"use client";

import { useRealtimeSubscription } from "@/hooks/use-realtime-subscription";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";
import {
  type BudgetLedgerSavingsGoal,
  firebaseToBudgetLedgerSavingsGoal,
} from "@/lib/firebase/schema/savings-goals";

const NO_GOALS: BudgetLedgerSavingsGoal[] = [];

export function useSavingsGoals(uid: string, ledgerId: string) {
  const { data, isLoading, error } = useRealtimeSubscription(
    uid && ledgerId
      ? `users/${uid}/budgetLedgerSavingsGoals/${ledgerId}`
      : undefined,
    (snapshot) =>
      snapshot.exists()
        ? parseCollection(
            `budgetLedgerSavingsGoals/${ledgerId}`,
            snapshot.val(),
            (id, entry) =>
              firebaseToBudgetLedgerSavingsGoal(id, ledgerId, entry),
          )
        : NO_GOALS,
  );

  return { savingsGoals: data ?? NO_GOALS, isLoading, error };
}
