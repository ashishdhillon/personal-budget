import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ledgersQueryKey } from "@/hooks/use-ledgers";
import { useUpdateTransaction } from "@/hooks/use-update-transaction";
import * as goalPurchaseService from "@/services/goal-purchase";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

function makeWrapper(queryClient = makeQueryClient()) {
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

const sampleData = {
  date: "2024-03-15",
  amount: 250,
  description: "Updated coffee",
};

describe("useUpdateTransaction", () => {
  it("calls updateTransactionAndGoalPurchase with the uid, ledgerId, id, and data", async () => {
    const spy = vi
      .spyOn(goalPurchaseService, "updateTransactionAndGoalPurchase")
      .mockResolvedValue(undefined);

    const { result } = renderHook(
      () => useUpdateTransaction("uid-123", "ledger-abc"),
      { wrapper: makeWrapper() },
    );

    result.current.mutate({ id: "tx-xyz", data: sampleData });

    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith(
        "uid-123",
        "ledger-abc",
        "tx-xyz",
        sampleData,
      );
    });
  });

  it("reports success after the mutation resolves", async () => {
    vi.spyOn(
      goalPurchaseService,
      "updateTransactionAndGoalPurchase",
    ).mockResolvedValue(undefined);

    const { result } = renderHook(
      () => useUpdateTransaction("uid-123", "ledger-abc"),
      { wrapper: makeWrapper() },
    );

    result.current.mutate({ id: "tx-xyz", data: sampleData });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
  });

  it("marks the user's ledgers list stale once the update lands", async () => {
    vi.spyOn(
      goalPurchaseService,
      "updateTransactionAndGoalPurchase",
    ).mockResolvedValue(undefined);
    const queryClient = makeQueryClient();
    queryClient.setQueryData(ledgersQueryKey("uid-123"), []);

    const { result } = renderHook(
      () => useUpdateTransaction("uid-123", "ledger-abc"),
      { wrapper: makeWrapper(queryClient) },
    );
    await result.current.mutateAsync({ id: "tx-xyz", data: sampleData });

    expect(
      queryClient.getQueryState(ledgersQueryKey("uid-123"))?.isInvalidated,
    ).toBe(true);
  });

  it("rejects with an error when uid is empty", async () => {
    const spy = vi.spyOn(
      goalPurchaseService,
      "updateTransactionAndGoalPurchase",
    );

    const { result } = renderHook(
      () => useUpdateTransaction("", "ledger-abc"),
      { wrapper: makeWrapper() },
    );

    result.current.mutate({ id: "tx-xyz", data: sampleData });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(spy).not.toHaveBeenCalled();
  });

  it("rejects with an error when ledgerId is empty", async () => {
    const spy = vi.spyOn(
      goalPurchaseService,
      "updateTransactionAndGoalPurchase",
    );

    const { result } = renderHook(() => useUpdateTransaction("uid-123", ""), {
      wrapper: makeWrapper(),
    });

    result.current.mutate({ id: "tx-xyz", data: sampleData });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(spy).not.toHaveBeenCalled();
  });
});
