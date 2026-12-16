import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useDeleteInvestmentAccount } from "@/hooks/use-delete-investment-account";
import {
  makeInvestmentAccount,
  makeInvestmentsSummaryData,
} from "@/lib/reconciliation/fixtures";
import type { InvestmentsSummaryData } from "@/lib/reconciliation/investments-summary";

const mockDeleteInvestmentAccount = vi.fn();

vi.mock("@/services/investment-accounts", () => ({
  deleteInvestmentAccount: (...args: unknown[]): Promise<void> =>
    mockDeleteInvestmentAccount(...args) as Promise<void>,
}));

function makeWrapper(queryClient = new QueryClient()) {
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("useDeleteInvestmentAccount", () => {
  it("calls deleteInvestmentAccount with the id", async () => {
    mockDeleteInvestmentAccount.mockResolvedValue(undefined);
    const { result } = renderHook(() => useDeleteInvestmentAccount("uid-1"), {
      wrapper: makeWrapper(),
    });

    await act(async () => {
      await result.current.deleteOne("acct-1");
    });

    expect(mockDeleteInvestmentAccount).toHaveBeenCalledWith("uid-1", "acct-1");
  });

  it("sets isDeleting true during deletion and false after", async () => {
    let resolve!: () => void;
    mockDeleteInvestmentAccount.mockReturnValue(
      new Promise<void>((r) => {
        resolve = r;
      }),
    );

    const { result } = renderHook(() => useDeleteInvestmentAccount("uid-1"), {
      wrapper: makeWrapper(),
    });

    let deletePromise!: Promise<void>;
    act(() => {
      deletePromise = result.current.deleteOne("acct-1");
    });

    expect(result.current.isDeleting).toBe(true);

    await act(async () => {
      resolve();
      await deletePromise;
    });

    expect(result.current.isDeleting).toBe(false);
  });

  it("throws and resets isDeleting when uid is empty", async () => {
    const { result } = renderHook(() => useDeleteInvestmentAccount(""), {
      wrapper: makeWrapper(),
    });

    await expect(
      act(async () => {
        await result.current.deleteOne("acct-1");
      }),
    ).rejects.toThrow(
      "Cannot delete investment account: user is not authenticated",
    );

    expect(result.current.isDeleting).toBe(false);
  });
});

describe("useDeleteInvestmentAccount — investments summary", () => {
  const stocks = makeInvestmentAccount({ id: "stocks" });
  const bonds = makeInvestmentAccount({
    id: "acct-1",
    name: "Bonds",
    targetPercent: 40,
  });

  it("refetches the computed figures", async () => {
    mockDeleteInvestmentAccount.mockResolvedValue(undefined);
    const queryClient = new QueryClient();
    queryClient.setQueryData(
      ["investments-summary", "uid-1", "2026-03"],
      makeInvestmentsSummaryData({ accounts: [stocks, bonds] }),
    );
    const { result } = renderHook(() => useDeleteInvestmentAccount("uid-1"), {
      wrapper: makeWrapper(queryClient),
    });

    await act(async () => {
      await result.current.deleteOne("acct-1");
    });

    expect(
      queryClient.getQueryState(["investments-summary", "uid-1", "2026-03"])
        ?.isInvalidated,
    ).toBe(true);
  });

  it("removes the deleted holding", async () => {
    mockDeleteInvestmentAccount.mockResolvedValue(undefined);
    const queryClient = new QueryClient();
    queryClient.setQueryData(
      ["investments-summary", "uid-1", "2026-03"],
      makeInvestmentsSummaryData({ accounts: [stocks, bonds] }),
    );
    const { result } = renderHook(() => useDeleteInvestmentAccount("uid-1"), {
      wrapper: makeWrapper(queryClient),
    });

    await act(async () => {
      await result.current.deleteOne("acct-1");
    });

    expect(
      queryClient.getQueryData<InvestmentsSummaryData>([
        "investments-summary",
        "uid-1",
        "2026-03",
      ])?.accounts,
    ).toEqual([stocks]);
  });
});
