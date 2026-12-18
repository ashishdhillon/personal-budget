"use client";

import { useMemo } from "react";

import { useAllSavingsGoals } from "@/hooks/use-all-savings-goals";
import { useAllTransactions } from "@/hooks/use-all-transactions";
import { withGoalFunding } from "@/lib/funded-savings-goals";

/**
 * Every ledger's goals with their funding, each derived from its own
 * ledger's transactions (`withGoalFunding`), kept live.
 */
export function useAllFundedSavingsGoals(uid: string) {
  const goals = useAllSavingsGoals(uid);
  const transactions = useAllTransactions(uid);
  const fundedGoals = useMemo(
    () => withGoalFunding(goals.goals, transactions.transactions),
    [goals.goals, transactions.transactions],
  );

  return {
    goals: fundedGoals,
    isLoading: goals.isLoading || transactions.isLoading,
    error: goals.error ?? transactions.error,
  };
}
