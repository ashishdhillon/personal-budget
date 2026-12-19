import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useInvestmentsSummary } from "@/hooks/use-investments-summary";
import { Posture } from "@/lib/firebase/schema/investments";
import {
  makeInvestmentAccount,
  makeInvestmentsSummary,
  makeInvestmentsSummaryData,
  makeLedgerMonthFigures,
} from "@/lib/reconciliation/fixtures";
import * as investmentsService from "@/services/investments-summary";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 2, 15));
});

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function makeWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

/** Loads one ledger's figures, then makes a refetch fail. */
async function loadThenFailRefetch() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
  const spy = vi
    .spyOn(investmentsService, "getInvestmentsSummary")
    .mockResolvedValue({
      accounts: [],
      ledgerFigures: [makeLedgerMonthFigures()],
      posture: Posture.Balanced,
      summary: makeInvestmentsSummary(),
    });
  const { result } = renderHook(() => useInvestmentsSummary("uid-1"), {
    wrapper,
  });
  await waitFor(() => {
    expect(result.current.ledgerFigures).toHaveLength(1);
  });
  spy.mockRejectedValue(new Error("Investments request failed: 500"));
  await queryClient.refetchQueries();
  await waitFor(() => {
    expect(
      queryClient.getQueryState(["investments-summary", "uid-1", "2026-03"])
        ?.status,
    ).toBe("error");
  });
  return { queryClient, result, spy };
}

describe("useInvestmentsSummary", () => {
  it("does not fetch when uid is empty", () => {
    const spy = vi.spyOn(investmentsService, "getInvestmentsSummary");
    renderHook(() => useInvestmentsSummary(""), { wrapper: makeWrapper() });
    expect(spy).not.toHaveBeenCalled();
  });

  it("requests the current local month", async () => {
    const spy = vi
      .spyOn(investmentsService, "getInvestmentsSummary")
      .mockResolvedValue({
        accounts: [],
        ledgerFigures: [],
        posture: Posture.Balanced,
        summary: makeInvestmentsSummary(),
      });
    renderHook(() => useInvestmentsSummary("uid-1"), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith("2026-03");
    });
  });

  it("returns the fetched figures", async () => {
    const data = {
      accounts: [makeInvestmentAccount()],
      ledgerFigures: [makeLedgerMonthFigures()],
      posture: Posture.Conservative,
      summary: makeInvestmentsSummary({ totalInvested: 140 }),
    };
    vi.spyOn(investmentsService, "getInvestmentsSummary").mockResolvedValue(
      data,
    );
    const { result } = renderHook(() => useInvestmentsSummary("uid-1"), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => {
      expect(result.current.summary).toEqual(data.summary);
    });
  });

  it("is loading while the first request waits for the network", () => {
    onlineManager.setOnline(false);
    const { result } = renderHook(() => useInvestmentsSummary("uid-1"), {
      wrapper: makeWrapper(),
    });
    expect(result.current.isLoading).toBe(true);
  });

  it("has not failed while the request is pending", () => {
    vi.spyOn(investmentsService, "getInvestmentsSummary").mockReturnValue(
      new Promise(() => undefined),
    );
    const { result } = renderHook(() => useInvestmentsSummary("uid-1"), {
      wrapper: makeWrapper(),
    });
    expect(result.current.loadFailed).toBe(false);
  });

  it("keeps the last good figures when a refetch fails", async () => {
    const { result } = await loadThenFailRefetch();
    expect(result.current.ledgerFigures).toHaveLength(1);
  });

  it("does not report a failed load when a refetch fails", async () => {
    const { result } = await loadThenFailRefetch();
    expect(result.current.loadFailed).toBe(false);
  });

  it("reports a failed refresh when a refetch fails", async () => {
    const { result } = await loadThenFailRefetch();
    expect(result.current.refreshFailed).toBe(true);
  });

  it("keeps reporting a failed refresh while the next refetch is under way", async () => {
    const { queryClient, result, spy } = await loadThenFailRefetch();
    spy.mockReturnValue(new Promise(() => undefined));
    act(() => {
      void queryClient.refetchQueries();
    });
    await waitFor(() => {
      expect(queryClient.isFetching()).toBe(1);
    });
    expect(result.current.refreshFailed).toBe(true);
  });

  it("reports a failed refresh before the retries finish", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retryDelay: 60_000 } },
    });
    queryClient.setQueryData(
      ["investments-summary", "uid-1", "2026-03"],
      makeInvestmentsSummaryData(),
    );
    vi.spyOn(investmentsService, "getInvestmentsSummary").mockRejectedValue(
      new Error("Investments request failed: 500"),
    );
    const { result } = renderHook(() => useInvestmentsSummary("uid-1"), {
      wrapper: ({ children }: { children: React.ReactNode }) =>
        createElement(QueryClientProvider, { client: queryClient }, children),
    });
    await waitFor(() => {
      expect(result.current.refreshFailed).toBe(true);
    });
  });

  it("reports a failed load", async () => {
    vi.spyOn(investmentsService, "getInvestmentsSummary").mockRejectedValue(
      new Error("Investments request failed: 500"),
    );
    const { result } = renderHook(() => useInvestmentsSummary("uid-1"), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => {
      expect(result.current.loadFailed).toBe(true);
    });
  });
});
