"use client";

import { useQuery } from "@tanstack/react-query";

import { Posture } from "@/lib/firebase/schema/investments";
import {
  computeInvestmentsSummary,
  type InvestmentsSummaryData,
} from "@/lib/reconciliation/investments-summary";
import { getInvestmentsSummary } from "@/services/investments-summary";

const NO_DATA: InvestmentsSummaryData = {
  accounts: [],
  ledgerFigures: [],
  posture: Posture.Balanced,
  summary: computeInvestmentsSummary({
    accountBalances: undefined,
    accounts: [],
    ledgerFigures: [],
    posture: Posture.Balanced,
  }),
};

function currentMonth(): string {
  const now = new Date();
  return `${String(now.getFullYear())}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * The Investments page's figures for the current local month, from
 * `/api/investments`. `loadFailed` is true only when no figures could be
 * loaded; a failed background refetch keeps the last good figures.
 */
export function useInvestmentsSummary(uid: string) {
  const month = currentMonth();
  const { data, isLoading, error } = useQuery({
    queryKey: ["investments-summary", uid, month],
    queryFn: () => getInvestmentsSummary(month),
    enabled: uid.length > 0,
  });

  return {
    ...(data ?? NO_DATA),
    isLoading,
    loadFailed: error !== null && data === undefined,
  };
}
