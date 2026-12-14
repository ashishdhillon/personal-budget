import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  makeReconciliation,
  makeSaveReconciliationInput,
} from "@/lib/reconciliation/fixtures";
import * as reconciliationsService from "@/services/reconciliations";

import { useSaveReconciliation } from "./use-save-reconciliation";
import { savedReconciliationQueryKey } from "./use-saved-reconciliation";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

function makeWrapper(queryClient: QueryClient) {
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

describe("useSaveReconciliation", () => {
  it("saves the entries for the month", async () => {
    const spy = vi
      .spyOn(reconciliationsService, "saveReconciliation")
      .mockResolvedValue(makeReconciliation({ month: "2026-09" }));
    const input = makeSaveReconciliationInput();
    const { result } = renderHook(
      () => useSaveReconciliation("uid-1", "2026-09"),
      { wrapper: makeWrapper(makeQueryClient()) },
    );
    result.current.mutate(input);
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith("2026-09", input);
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
    result.current.mutate(makeSaveReconciliationInput());
    await waitFor(() => {
      expect(
        queryClient.getQueryData(
          savedReconciliationQueryKey("uid-1", "2026-09"),
        ),
      ).toEqual(saved);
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
    result.current.mutate(makeSaveReconciliationInput());
    await waitFor(() => {
      expect(cancel).toHaveBeenCalledWith({
        queryKey: savedReconciliationQueryKey("uid-1", "2026-09"),
      });
    });
  });

  it("rejects without a user", async () => {
    const spy = vi.spyOn(reconciliationsService, "saveReconciliation");
    const { result } = renderHook(() => useSaveReconciliation("", "2026-09"), {
      wrapper: makeWrapper(makeQueryClient()),
    });
    result.current.mutate(makeSaveReconciliationInput());
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(spy).not.toHaveBeenCalled();
  });
});
