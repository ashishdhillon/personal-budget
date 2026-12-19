"use client";

import { useQuery } from "@tanstack/react-query";

import { Posture } from "@/lib/firebase/schema/investments";
import {
  computeInvestmentsSummary,
  type InvestmentsSummaryData,
} from "@/lib/reconciliation/investments-summary";
import { currentReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";
import { getInvestmentsSummary } from "@/services/investments-summary";

const NO_DATA: InvestmentsSummaryData = {
  accounts: [],
  holdingSnapshot: undefined,
  ledgerFigures: [],
  posture: Posture.Balanced,
  summary: computeInvestmentsSummary({
    accounts: [],
    hasCashAccounts: true,
    ledgerFigures: [],
    outcome: { holdingsNeeded: false, result: undefined },
  }),
};

/**
 * The Investments page's figures for the current local month, from
 * `/api/investments`. `loadFailed` is true only when no figures could be
 * loaded. A failed refetch keeps the last good figures and sets
 * `refreshFailed`, since they may be out of date. It is set from the first
 * failed attempt, without waiting for the retries, and stays set while a later
 * refetch is under way. Saving a change clears it until that change's own
 * refetch fails.
 */
export function useInvestmentsSummary(uid: string) {
  const month = currentReconciliationMonth();
  const { data, error, failureCount, isPending } = useQuery({
    queryKey: ["investments-summary", uid, month],
    queryFn: () => getInvestmentsSummary(month),
    enabled: uid.length > 0,
  });

  return {
    ...(data ?? NO_DATA),
    // Not react-query's `isLoading`, which is false while a first load is paused
    // offline and would show the empty figures as real ones.
    isLoading: uid.length > 0 && isPending,
    loadFailed: error !== null && data === undefined,
    refreshFailed: (error !== null || failureCount > 0) && data !== undefined,
  };
}
