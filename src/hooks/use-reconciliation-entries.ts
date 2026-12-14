"use client";

import { useMemo, useState } from "react";

import type {
  CardBalances,
  Reconciliation,
} from "@/lib/firebase/schema/reconciliations";
import { currentReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";

export interface ReconciliationEntriesOptions {
  month: string;
  /** The month's saved reconciliation, `null` if it was never saved. */
  savedQuery: { data: Reconciliation | null | undefined; isFetching: boolean };
  uid: string;
}

/**
 * The values entered for a month on /reconcile, starting from its saved ones.
 */
export function useReconciliationEntries({
  month,
  savedQuery,
  uid,
}: ReconciliationEntriesOptions) {
  const [accountBalances, setAccountBalances] = useState<
    Record<string, number | undefined>
  >({});
  const [cardBalances, setCardBalances] = useState<
    Record<string, CardBalances | undefined>
  >({});
  const [expenseAmounts, setExpenseAmounts] = useState<
    Record<string, number | undefined>
  >({});
  const [holdingBalances, setHoldingBalances] = useState<
    Record<string, number | undefined>
  >({});
  const [alreadyInvested, setAlreadyInvested] = useState<number | undefined>(
    undefined,
  );
  // The `uid:month` whose saved entries have been loaded into the inputs.
  const [loadedKey, setLoadedKey] = useState<string>();
  const saved = savedQuery.data ?? undefined;

  // Load a month's saved entries (blank if never saved) once each time the
  // month is opened, from fresh data only: a cached copy may be out of date,
  // so wait out its refetch. Edits then take over. The inputs are hidden until
  // then, so nothing typed can be overwritten.
  const monthKey = `${uid}:${month}`;
  const isLoaded = loadedKey === monthKey;
  if (savedQuery.data !== undefined && !savedQuery.isFetching && !isLoaded) {
    setLoadedKey(monthKey);
    setAccountBalances(saved?.accountBalances ?? {});
    setCardBalances(saved?.cardBalances ?? {});
    setExpenseAmounts(saved?.expenseAmounts ?? {});
    setHoldingBalances(saved?.holdingBalances ?? {});
    setAlreadyInvested(saved?.alreadyInvestedThisMonth);
  }

  // Saving a past month again keeps its fixed expenses as they were: a change
  // to an expense applies from now on.
  const isPastMonth = month < currentReconciliationMonth();
  const keptExpenseAmounts = isPastMonth ? saved?.expenseAmounts : undefined;

  const entries = useMemo(
    () => ({
      accountBalances,
      alreadyInvestedThisMonth: alreadyInvested ?? 0,
      cardBalances,
      expenseAmounts,
      holdingBalances,
      keptExpenseAmounts,
    }),
    [
      accountBalances,
      alreadyInvested,
      cardBalances,
      expenseAmounts,
      holdingBalances,
      keptExpenseAmounts,
    ],
  );

  return {
    /** Undefined while blank; `entries` counts that as zero. */
    alreadyInvested,
    entries,
    isLoaded,
    isPastMonth,
    /** Loads the month again, dropping any edits. */
    reload: () => {
      setLoadedKey(undefined);
    },
    setAccountBalances,
    setAlreadyInvested,
    setCardBalances,
    setExpenseAmounts,
    setHoldingBalances,
  };
}
