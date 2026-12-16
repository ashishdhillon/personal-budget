import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useUpdateInvestmentAccount } from "@/hooks/use-update-investment-account";
import {
  makeInvestmentAccount,
  makeInvestmentsSummaryData,
} from "@/lib/reconciliation/fixtures";
import type { InvestmentsSummaryData } from "@/lib/reconciliation/investments-summary";

const mockUpdateInvestmentAccount = vi.fn();

vi.mock("@/services/investment-accounts", () => ({
  updateInvestmentAccount: (...args: unknown[]): Promise<void> =>
    mockUpdateInvestmentAccount(...args) as Promise<void>,
}));

function makeWrapper(queryClient = new QueryClient()) {
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("useUpdateInvestmentAccount", () => {
  it("calls updateInvestmentAccount with the id and data", async () => {
    mockUpdateInvestmentAccount.mockResolvedValue(undefined);
    const { result } = renderHook(() => useUpdateInvestmentAccount("uid-1"), {
      wrapper: makeWrapper(),
    });

    await act(async () => {
      await result.current.updateOne("acct-1", { targetPercent: 55 });
    });

    expect(mockUpdateInvestmentAccount).toHaveBeenCalledWith(
      "uid-1",
      "acct-1",
      {
        targetPercent: 55,
      },
    );
  });

  it("sets isSubmitting true during submission and false after", async () => {
    let resolve!: () => void;
    mockUpdateInvestmentAccount.mockReturnValue(
      new Promise<void>((r) => {
        resolve = r;
      }),
    );

    const { result } = renderHook(() => useUpdateInvestmentAccount("uid-1"), {
      wrapper: makeWrapper(),
    });

    let updatePromise!: Promise<void>;
    act(() => {
      updatePromise = result.current.updateOne("acct-1", { targetPercent: 55 });
    });

    expect(result.current.isSubmitting).toBe(true);

    await act(async () => {
      resolve();
      await updatePromise;
    });

    expect(result.current.isSubmitting).toBe(false);
  });

  it("throws and resets isSubmitting when uid is empty", async () => {
    const { result } = renderHook(() => useUpdateInvestmentAccount(""), {
      wrapper: makeWrapper(),
    });

    await expect(
      act(async () => {
        await result.current.updateOne("acct-1", { targetPercent: 55 });
      }),
    ).rejects.toThrow(
      "Cannot update investment account: user is not authenticated",
    );

    expect(result.current.isSubmitting).toBe(false);
  });
});

describe("useUpdateInvestmentAccount — investments summary", () => {
  const stocks = makeInvestmentAccount({ id: "stocks" });
  const bonds = makeInvestmentAccount({
    id: "acct-1",
    name: "Bonds",
    targetPercent: 40,
  });

  it("refetches the computed figures", async () => {
    mockUpdateInvestmentAccount.mockResolvedValue(undefined);
    const queryClient = new QueryClient();
    queryClient.setQueryData(
      ["investments-summary", "uid-1", "2026-03"],
      makeInvestmentsSummaryData({ accounts: [stocks, bonds] }),
    );
    const { result } = renderHook(() => useUpdateInvestmentAccount("uid-1"), {
      wrapper: makeWrapper(queryClient),
    });

    await act(async () => {
      await result.current.updateOne("acct-1", { targetPercent: 55 });
    });

    expect(
      queryClient.getQueryState(["investments-summary", "uid-1", "2026-03"])
        ?.isInvalidated,
    ).toBe(true);
  });

  it("shows the updated holding", async () => {
    mockUpdateInvestmentAccount.mockResolvedValue(undefined);
    const queryClient = new QueryClient();
    queryClient.setQueryData(
      ["investments-summary", "uid-1", "2026-03"],
      makeInvestmentsSummaryData({ accounts: [stocks, bonds] }),
    );
    const { result } = renderHook(() => useUpdateInvestmentAccount("uid-1"), {
      wrapper: makeWrapper(queryClient),
    });

    await act(async () => {
      await result.current.updateOne("acct-1", { targetPercent: 55 });
    });

    expect(
      queryClient.getQueryData<InvestmentsSummaryData>([
        "investments-summary",
        "uid-1",
        "2026-03",
      ])?.accounts,
    ).toEqual([stocks, { ...bonds, targetPercent: 55 }]);
  });
});
