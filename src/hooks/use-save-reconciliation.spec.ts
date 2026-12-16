import {
  QueryClient,
  QueryClientProvider,
  type QueryKey,
} from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useInvestmentsSummary } from "@/hooks/use-investments-summary";
import { useSaveReconciliation } from "@/hooks/use-save-reconciliation";
import {
  savedReconciliationQueryKey,
  useSavedReconciliation,
} from "@/hooks/use-saved-reconciliation";
import { Posture } from "@/lib/firebase/schema/investments";
import {
  makeInvestmentsSummaryData,
  makeReconciliation,
  makeSaveReconciliationInput,
} from "@/lib/reconciliation/fixtures";
import * as investmentsService from "@/services/investments-summary";
import * as reconciliationsService from "@/services/reconciliations";

const { Aggressive, Balanced } = Posture;

const variables = {
  input: makeSaveReconciliationInput(),
  replacesSavedAt: new Date("2026-09-30T08:00:00.000Z"),
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makeQueryClient(staleTime = 0) {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime },
      mutations: { retry: false },
    },
  });
}

function makeWrapper(queryClient: QueryClient) {
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

/** Starts a fetch of the month; the returned function ends it with an old copy. */
function startOlderFetch(queryClient: QueryClient, queryKey: QueryKey) {
  let finish: () => void = () => undefined;
  void queryClient
    .query({
      queryKey,
      queryFn: () =>
        new Promise((resolve) => {
          finish = () => {
            resolve(makeReconciliation({ alreadyInvestedThisMonth: 1 }));
          };
        }),
    })
    .catch(() => undefined);
  return () => {
    finish();
  };
}

describe("useSaveReconciliation", () => {
  it("saves the entries for the month", async () => {
    const spy = vi
      .spyOn(reconciliationsService, "saveReconciliation")
      .mockResolvedValue(makeReconciliation({ month: "2026-09" }));
    const { result } = renderHook(
      () => useSaveReconciliation("uid-1", "2026-09"),
      { wrapper: makeWrapper(makeQueryClient()) },
    );
    result.current.mutate(variables);
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith(
        "2026-09",
        variables.input,
        variables.replacesSavedAt,
      );
    });
  });

  it("caches the saved reconciliation as the month's", async () => {
    const saved = makeReconciliation({ month: "2026-09" });
    vi.spyOn(reconciliationsService, "saveReconciliation").mockResolvedValue(
      saved,
    );
    const queryClient = makeQueryClient();
    const { result } = renderHook(
      () => useSaveReconciliation("uid-1", "2026-09"),
      { wrapper: makeWrapper(queryClient) },
    );
    result.current.mutate(variables);
    await waitFor(() => {
      expect(
        queryClient.getQueryData(
          savedReconciliationQueryKey("uid-1", "2026-09"),
        ),
      ).toEqual(saved);
    });
  });

  it("drops the Investments page's figures from before the save", async () => {
    vi.spyOn(reconciliationsService, "saveReconciliation").mockResolvedValue(
      makeReconciliation({ month: "2026-09" }),
    );
    const queryClient = makeQueryClient();
    const queryKey = ["investments-summary", "uid-1", "2026-09"];
    queryClient.setQueryData(queryKey, makeInvestmentsSummaryData());
    const { result } = renderHook(
      () => useSaveReconciliation("uid-1", "2026-09"),
      { wrapper: makeWrapper(queryClient) },
    );
    result.current.mutate(variables);
    await waitFor(() => {
      expect(queryClient.getQueryData(queryKey)).toBeUndefined();
    });
  });

  it("reloads the Investments page's figures when it is already open", async () => {
    vi.spyOn(reconciliationsService, "saveReconciliation").mockResolvedValue(
      makeReconciliation({ month: "2026-09" }),
    );
    const figures = vi
      .spyOn(investmentsService, "getInvestmentsSummary")
      .mockResolvedValue(makeInvestmentsSummaryData({ posture: Balanced }));
    const { result } = renderHook(
      () => ({
        page: useInvestmentsSummary("uid-1"),
        save: useSaveReconciliation("uid-1", "2026-09"),
      }),
      { wrapper: makeWrapper(makeQueryClient()) },
    );
    await waitFor(() => {
      expect(result.current.page.posture).toBe(Balanced);
    });
    figures.mockResolvedValue(
      makeInvestmentsSummaryData({ posture: Aggressive }),
    );
    result.current.save.mutate(variables);
    await waitFor(() => {
      expect(result.current.page.posture).toBe(Aggressive);
    });
  });

  it("cancels an in-flight fetch of the month before saving", async () => {
    vi.spyOn(reconciliationsService, "saveReconciliation").mockResolvedValue(
      makeReconciliation({ month: "2026-09" }),
    );
    const queryClient = makeQueryClient();
    const cancel = vi.spyOn(queryClient, "cancelQueries");
    const { result } = renderHook(
      () => useSaveReconciliation("uid-1", "2026-09"),
      { wrapper: makeWrapper(queryClient) },
    );
    result.current.mutate(variables);
    await waitFor(() => {
      expect(cancel).toHaveBeenCalledWith({
        queryKey: savedReconciliationQueryKey("uid-1", "2026-09"),
      });
    });
  });

  it("keeps the save when an older fetch finishes after it", async () => {
    const saved = makeReconciliation({ month: "2026-09" });
    const queryClient = makeQueryClient();
    const queryKey = savedReconciliationQueryKey("uid-1", "2026-09");
    let finishFetch: () => void = () => undefined;
    vi.spyOn(reconciliationsService, "saveReconciliation").mockImplementation(
      () => {
        finishFetch = startOlderFetch(queryClient, queryKey);
        return Promise.resolve(saved);
      },
    );
    const { result } = renderHook(
      () => useSaveReconciliation("uid-1", "2026-09"),
      { wrapper: makeWrapper(queryClient) },
    );
    await result.current.mutateAsync(variables);
    finishFetch();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(queryClient.getQueryData(queryKey)).toEqual(saved);
  });

  it("rejects without a user", async () => {
    const spy = vi.spyOn(reconciliationsService, "saveReconciliation");
    const { result } = renderHook(() => useSaveReconciliation("", "2026-09"), {
      wrapper: makeWrapper(makeQueryClient()),
    });
    result.current.mutate(variables);
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(spy).not.toHaveBeenCalled();
  });
});

describe("useSaveReconciliation — a save that fails", () => {
  const queryKey = savedReconciliationQueryKey("uid-1", "2026-09");
  const stored = makeReconciliation({ month: "2026-09" });

  function failSave() {
    vi.spyOn(reconciliationsService, "saveReconciliation").mockRejectedValue(
      new Error("timed out"),
    );
    vi.spyOn(reconciliationsService, "getReconciliation").mockResolvedValue(
      stored,
    );
    // The cached month stays fresh, so only the failed save loads it again.
    const queryClient = makeQueryClient(Infinity);
    queryClient.setQueryData(
      queryKey,
      makeReconciliation({ alreadyInvestedThisMonth: 1, month: "2026-09" }),
    );
    const { result } = renderHook(
      () => ({
        month: useSavedReconciliation("uid-1", "2026-09"),
        save: useSaveReconciliation("uid-1", "2026-09"),
      }),
      { wrapper: makeWrapper(queryClient) },
    );
    result.current.save.mutate(variables);
    return { queryClient, result };
  }

  it("loads what is saved now", async () => {
    const { result } = failSave();
    await waitFor(() => {
      expect(result.current.month.data).toEqual(stored);
    });
  });

  it("drops the Investments page's figures, as it may be stored", async () => {
    const { queryClient, result } = failSave();
    const figures = ["investments-summary", "uid-1", "2026-09"];
    queryClient.setQueryData(figures, makeInvestmentsSummaryData());
    await waitFor(() => {
      expect(result.current.save.isError).toBe(true);
    });
    expect(queryClient.getQueryData(figures)).toBeUndefined();
  });
});
