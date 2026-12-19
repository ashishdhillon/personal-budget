"use client";

import { useMemo } from "react";

import { useReconciliation } from "@/hooks/use-reconciliation";
import { useStoredReconciliation } from "@/hooks/use-stored-reconciliation";
import { CASH_TIERS } from "@/lib/reconciliation/cash-tiers";
import {
  currentReconciliationMonth,
  shiftReconciliationMonth,
} from "@/lib/reconciliation/reconciliation-month";
import { storedEntries } from "@/lib/reconciliation/stored-entries";

/**
 * Where this local month's reconciliation stands, worked out from its stored
 * inputs as /reconcile does, and last month as it closed. `lastClosed` is
 * undefined until last month has closed; `isLastUnavailable` says it couldn't
 * be read.
 */
export function useMonthStanding(uid: string) {
  const month = currentReconciliationMonth();
  const lastMonth = shiftReconciliationMonth(month, -1);
  const stored = useStoredReconciliation(uid, month);
  const last = useStoredReconciliation(uid, lastMonth);
  const entries = useMemo(
    () => storedEntries(stored.data ?? undefined),
    [stored.data],
  );
  const {
    accounts,
    error,
    hasUnreadableHolding,
    isLoading,
    outcome,
    refreshFailed,
  } = useReconciliation(uid, month, entries);

  return {
    error: error ?? stored.error,
    hasCashAccounts: accounts.some((a) => CASH_TIERS.has(a.tier)),
    hasUnreadableHolding,
    isLastUnavailable:
      last.error !== undefined || last.data?.closedUnreadable === true,
    isLoading: isLoading || stored.isLoading || last.isLoading,
    lastClosed: last.data?.closed,
    lastMonth,
    outcome,
    refreshFailed,
  };
}
