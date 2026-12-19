"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { useCreditCards } from "@/hooks/use-credit-cards";
import { useInvestmentAccounts } from "@/hooks/use-investment-accounts";
import { useReconciliationAccounts } from "@/hooks/use-reconciliation-accounts";
import { useReconciliationExpenses } from "@/hooks/use-reconciliation-expenses";
import { useReconciliationPosture } from "@/hooks/use-reconciliation-posture";
import { unlinkMissingCards } from "@/lib/credit-cards/available-cards";
import { calculateReconciliation } from "@/lib/reconciliation/reconciliation-result";
import type { ReconciliationEntryValues } from "@/lib/reconciliation/stored-entries";
import { getLedgerMonthFigures } from "@/services/ledger-figures";

/**
 * Combines the user's accounts, credit cards, expenses, investment holdings,
 * posture and the month's ledger figures with the values entered for the month,
 * and runs the reconciliation engine over them. The computation lives in the pure
 * `calculateReconciliation`, so a server path can run it too.
 */
export function useReconciliation(
  uid: string,
  month: string,
  entries: ReconciliationEntryValues,
) {
  const accountsQuery = useReconciliationAccounts(uid);
  const expensesQuery = useReconciliationExpenses(uid);
  const cardsQuery = useCreditCards(uid, expensesQuery.reconciliationExpenses);
  const holdingsQuery = useInvestmentAccounts(uid);
  const postureQuery = useReconciliationPosture(uid);
  const figuresQuery = useQuery({
    queryKey: ["ledger-figures", uid, month],
    queryFn: () => getLedgerMonthFigures(month),
    enabled: uid.length > 0,
  });

  const accounts = accountsQuery.reconciliationAccounts;
  const { creditCards: cards, loadedCards } = cardsQuery;
  const storedExpenses = expensesQuery.reconciliationExpenses;
  const expenses = useMemo(
    () => unlinkMissingCards(storedExpenses, loadedCards),
    [storedExpenses, loadedCards],
  );
  const holdings = holdingsQuery.accounts;
  const { posture } = postureQuery;
  const ledgers = figuresQuery.data;
  // Not react-query's own `isLoading`, which is false while a first load waits
  // for the network and would make "not loaded" look like "no ledgers".
  const figuresLoading = uid.length > 0 && figuresQuery.isPending;

  const calculated = useMemo(
    () =>
      calculateReconciliation({
        ...entries,
        accounts,
        cards,
        expenses,
        holdings,
        ledgers: ledgers ?? [],
        posture,
      }),
    [accounts, cards, entries, expenses, holdings, ledgers, posture],
  );

  // Without every holding the investments look short by its balance, and the
  // recommendation would say to buy it again.
  const hasUnreadableHolding = holdingsQuery.hasUnreadable;
  const outcome = hasUnreadableHolding
    ? { ...calculated, result: undefined }
    : calculated;

  return {
    accounts,
    cards,
    error:
      accountsQuery.error ??
      cardsQuery.error ??
      expensesQuery.error ??
      holdingsQuery.error ??
      postureQuery.error ??
      // A failed refetch keeps the last figures: see `refreshFailed`.
      (figuresQuery.isRefetchError ? null : figuresQuery.error) ??
      undefined,
    expenses,
    /** The ledgers have loaded and there are none. */
    hasNoLedgers: ledgers?.length === 0,
    /** A holding couldn't be read, so `outcome` has no result. */
    hasUnreadableHolding,
    holdings,
    isLoading:
      accountsQuery.isLoading ||
      cardsQuery.isLoading ||
      expensesQuery.isLoading ||
      holdingsQuery.isLoading ||
      postureQuery.isLoading ||
      figuresLoading,
    /**
     * A fetch of the ledger figures or cards is under way, or waiting for the
     * network. The rest update live.
     */
    isRefreshing: figuresQuery.fetchStatus !== "idle" || cardsQuery.isFetching,
    loadedCards,
    outcome,
    posture,
    /** The ledger figures or cards shown are the last good ones. */
    refreshFailed: figuresQuery.isRefetchError || cardsQuery.refreshFailed,
  };
}
