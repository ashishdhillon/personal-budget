import type { QueryClient } from "@tanstack/react-query";

import type { InvestmentsSummaryData } from "@/lib/reconciliation/investments-summary";

/**
 * Shows a saved holding or posture change on the Investments page at once,
 * then refetches its computed figures in the background. The change stays
 * visible if the refetch fails, which `useInvestmentsSummary` reports as
 * `refreshFailed`.
 */
export function applyInvestmentsChange(
  queryClient: QueryClient,
  uid: string,
  change: (
    data: InvestmentsSummaryData,
  ) => Partial<Pick<InvestmentsSummaryData, "accounts" | "posture">>,
) {
  const queryKey = ["investments-summary", uid];
  queryClient.setQueriesData(
    { queryKey },
    (data: InvestmentsSummaryData | undefined) =>
      data === undefined ? undefined : { ...data, ...change(data) },
  );
  void queryClient.invalidateQueries({ queryKey });
}
