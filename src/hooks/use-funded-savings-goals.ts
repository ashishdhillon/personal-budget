"use client";

import { useMemo } from "react";

import { useSavingsGoals } from "@/hooks/use-savings-goals";
import { useTransactions } from "@/hooks/use-transactions";
import { shownWithFunding } from "@/lib/funded-savings-goals";
import { computeLedgerGoalFunding } from "@/lib/goal-ledger-funding";

/**
 * A ledger's goals with their funding, derived from the ledger's
 * transactions (`computeLedgerGoalFunding`), the replay's daily inflows,
 * which project goal ETAs, and the transactions themselves. Both sources are
 * kept live, so any deposit, expense or goal change re-derives every goal's
 * funding. Deleted goals take part in the replay but are left out of
 * `savingsGoals`.
 */
export function useFundedSavingsGoals(uid: string, ledgerId: string) {
  const goals = useSavingsGoals(uid, ledgerId);
  const transactions = useTransactions(uid, ledgerId);
  const funding = useMemo(
    () =>
      computeLedgerGoalFunding(goals.savingsGoals, transactions.transactions),
    [goals.savingsGoals, transactions.transactions],
  );
  const savingsGoals = useMemo(
    () => shownWithFunding(goals.savingsGoals, funding),
    [goals.savingsGoals, funding],
  );

  return {
    savingsGoals,
    inflows: funding.inflows,
    transactions: transactions.transactions,
    isLoading: goals.isLoading || transactions.isLoading,
    error: goals.error ?? transactions.error,
  };
}
