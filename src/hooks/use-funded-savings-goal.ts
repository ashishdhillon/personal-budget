"use client";

import { useFundedSavingsGoals } from "@/hooks/use-funded-savings-goals";
import { useSavingsGoal } from "@/hooks/use-savings-goal";
import { isGoalDeleted } from "@/lib/firebase/schema/savings-goals";

/**
 * One goal with its funding, derived from its ledger's transactions and its
 * sibling goals, which it shares deposits with (`useFundedSavingsGoals`).
 * Also returns those siblings, funded, open and closed, and the ledger's
 * daily inflows to its goals, which project goal ETAs. A deleted goal reads
 * as not found.
 */
export function useFundedSavingsGoal(uid: string, goalId: string) {
  const found = useSavingsGoal(uid, goalId);
  const ledger = useFundedSavingsGoals(uid, found.goal?.ledgerId ?? "");
  const goal = ledger.savingsGoals.find((g) => g.id === goalId);

  return {
    goal,
    inflows: ledger.inflows,
    ledgerGoals: ledger.savingsGoals,
    // Until the ledger's goals and transactions arrive, the goal has no
    // funding to show yet.
    isLoading:
      found.isLoading ||
      (found.goal !== undefined &&
        !isGoalDeleted(found.goal) &&
        goal === undefined) ||
      ledger.isLoading,
    error: found.error ?? ledger.error,
  };
}
