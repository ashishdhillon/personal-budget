"use client";

import { useAllSavingsGoals } from "@/hooks/use-all-savings-goals";
import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";

interface UseSavingsGoalResult {
  goal: BudgetLedgerSavingsGoal | undefined;
  isLoading: boolean;
  error: Error | undefined;
}

/**
 * One goal, kept live. Its ledger isn't known up front, so this reads every
 * ledger's goals and picks it out. A goal that can't be read is reported and
 * reads as not found.
 */
export function useSavingsGoal(
  uid: string,
  goalId: string,
): UseSavingsGoalResult {
  const { goals, isLoading, error } = useAllSavingsGoals(goalId ? uid : "");

  return { goal: goals.find((goal) => goal.id === goalId), isLoading, error };
}
