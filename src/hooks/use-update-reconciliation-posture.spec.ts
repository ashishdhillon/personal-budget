import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useUpdateReconciliationPosture } from "@/hooks/use-update-reconciliation-posture";
import { Posture } from "@/lib/firebase/schema/investments";
import { makeInvestmentsSummaryData } from "@/lib/reconciliation/fixtures";
import type { InvestmentsSummaryData } from "@/lib/reconciliation/investments-summary";

const mockUpdateUserSettings = vi.fn();

vi.mock("@/services/user-settings", () => ({
  updateUserSettings: (...args: unknown[]): Promise<void> =>
    mockUpdateUserSettings(...args) as Promise<void>,
}));

function makeWrapper(queryClient = new QueryClient()) {
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("useUpdateReconciliationPosture", () => {
  describe("setPosture", () => {
    it("calls updateUserSettings with the provided posture", async () => {
      mockUpdateUserSettings.mockResolvedValue(undefined);
      const { result } = renderHook(
        () => useUpdateReconciliationPosture("uid-1"),
        { wrapper: makeWrapper() },
      );

      await act(async () => {
        await result.current.setPosture(Posture.Conservative);
      });

      expect(mockUpdateUserSettings).toHaveBeenCalledWith("uid-1", {
        reconciliationPosture: Posture.Conservative,
      });
    });

    it("sets isSubmitting to true during update and false after", async () => {
      let resolve!: () => void;
      mockUpdateUserSettings.mockReturnValue(
        new Promise<void>((r) => {
          resolve = r;
        }),
      );

      const { result } = renderHook(
        () => useUpdateReconciliationPosture("uid-1"),
        { wrapper: makeWrapper() },
      );

      let setPosturePromise!: Promise<void>;
      act(() => {
        setPosturePromise = result.current.setPosture(Posture.Aggressive);
      });

      expect(result.current.isSubmitting).toBe(true);

      await act(async () => {
        resolve();
        await setPosturePromise;
      });

      expect(result.current.isSubmitting).toBe(false);
    });

    it("throws an error when uid is empty", async () => {
      const { result } = renderHook(() => useUpdateReconciliationPosture(""), {
        wrapper: makeWrapper(),
      });

      await expect(
        act(async () => {
          await result.current.setPosture(Posture.Balanced);
        }),
      ).rejects.toThrow("Cannot update posture: user is not authenticated");

      expect(mockUpdateUserSettings).not.toHaveBeenCalled();
    });
  });
});

describe("useUpdateReconciliationPosture — investments summary", () => {
  it("refetches the computed figures", async () => {
    mockUpdateUserSettings.mockResolvedValue(undefined);
    const queryClient = new QueryClient();
    queryClient.setQueryData(
      ["investments-summary", "uid-1", "2026-03"],
      makeInvestmentsSummaryData({ posture: Posture.Balanced }),
    );
    const { result } = renderHook(
      () => useUpdateReconciliationPosture("uid-1"),
      {
        wrapper: makeWrapper(queryClient),
      },
    );

    await act(async () => {
      await result.current.setPosture(Posture.Conservative);
    });

    expect(
      queryClient.getQueryState(["investments-summary", "uid-1", "2026-03"])
        ?.isInvalidated,
    ).toBe(true);
  });

  it("shows the new posture", async () => {
    mockUpdateUserSettings.mockResolvedValue(undefined);
    const queryClient = new QueryClient();
    queryClient.setQueryData(
      ["investments-summary", "uid-1", "2026-03"],
      makeInvestmentsSummaryData({ posture: Posture.Balanced }),
    );
    const { result } = renderHook(
      () => useUpdateReconciliationPosture("uid-1"),
      {
        wrapper: makeWrapper(queryClient),
      },
    );

    await act(async () => {
      await result.current.setPosture(Posture.Conservative);
    });

    expect(
      queryClient.getQueryData<InvestmentsSummaryData>([
        "investments-summary",
        "uid-1",
        "2026-03",
      ])?.posture,
    ).toEqual(Posture.Conservative);
  });
});
