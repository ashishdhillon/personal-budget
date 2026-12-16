import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import { applyInvestmentsChange } from "@/hooks/apply-investments-change";
import { Posture } from "@/lib/firebase/schema/investments";
import { makeInvestmentsSummaryData } from "@/lib/reconciliation/fixtures";
import type { InvestmentsSummaryData } from "@/lib/reconciliation/investments-summary";

const queryKey = ["investments-summary", "uid-1", "2026-03"];

describe("applyInvestmentsChange", () => {
  it("leaves figures that haven't loaded alone", () => {
    const queryClient = new QueryClient();
    applyInvestmentsChange(queryClient, "uid-1", () => ({
      posture: Posture.Conservative,
    }));
    expect(queryClient.getQueryData(queryKey)).toBeUndefined();
  });

  it("keeps the change when an older refetch finishes late", async () => {
    const before = makeInvestmentsSummaryData({ posture: Posture.Balanced });
    const queryClient = new QueryClient();
    queryClient.setQueryData(queryKey, before);
    let finishOlderRefetch: (data: InvestmentsSummaryData) => void = vi.fn();
    const queryFn = vi
      .fn<() => Promise<InvestmentsSummaryData>>()
      .mockReturnValueOnce(
        new Promise((resolve) => {
          finishOlderRefetch = resolve;
        }),
      )
      .mockReturnValue(new Promise(() => undefined));
    const unsubscribe = new QueryObserver(queryClient, {
      queryFn,
      queryKey,
    }).subscribe(() => undefined);

    applyInvestmentsChange(queryClient, "uid-1", () => ({
      posture: Posture.Conservative,
    }));
    await vi.waitFor(() => {
      expect(queryFn).toHaveBeenCalledTimes(2);
    });
    finishOlderRefetch(before);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(
      queryClient.getQueryData<InvestmentsSummaryData>(queryKey)?.posture,
    ).toBe(Posture.Conservative);
    unsubscribe();
  });
});
