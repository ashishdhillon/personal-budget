import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useDeleteTransaction } from "@/hooks/use-delete-transaction";
import { ledgersQueryKey } from "@/hooks/use-ledgers";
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

describe("useDeleteTransaction", () => {
  it("calls deleteTransactionAndGoalPurchase with the uid, ledgerId, and transaction id", async () => {
    const spy = vi
      .spyOn(goalPurchaseService, "deleteTransactionAndGoalPurchase")
      .mockResolvedValue(undefined);

    const { result } = renderHook(
      () => useDeleteTransaction("uid-123", "ledger-abc"),
      { wrapper: makeWrapper() },
    );

    result.current.mutate({ transactionId: "tx-xyz" });

    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith(
        "uid-123",
        "ledger-abc",
        "tx-xyz",
        undefined,
      );
    });
  });

  it("passes on what becomes of a closed goal", async () => {
    const spy = vi
      .spyOn(goalPurchaseService, "deleteTransactionAndGoalPurchase")
      .mockResolvedValue(undefined);

    const { result } = renderHook(
      () => useDeleteTransaction("uid-123", "ledger-abc"),
      { wrapper: makeWrapper() },
    );

    result.current.mutate({
      transactionId: "tx-xyz",
      closedGoal: "delete-goal",
    });

    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith(
        "uid-123",
        "ledger-abc",
        "tx-xyz",
        "delete-goal",
      );
    });
  });

  it("reports success after the mutation resolves", async () => {
    vi.spyOn(
      goalPurchaseService,
      "deleteTransactionAndGoalPurchase",
    ).mockResolvedValue(undefined);

    const { result } = renderHook(
      () => useDeleteTransaction("uid-123", "ledger-abc"),
      { wrapper: makeWrapper() },
    );

    result.current.mutate({ transactionId: "tx-xyz" });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
  });

  it("marks the user's ledgers list stale once the delete lands", async () => {
    vi.spyOn(
      goalPurchaseService,
      "deleteTransactionAndGoalPurchase",
    ).mockResolvedValue(undefined);
    const queryClient = makeQueryClient();
    queryClient.setQueryData(ledgersQueryKey("uid-123"), []);

    const { result } = renderHook(
      () => useDeleteTransaction("uid-123", "ledger-abc"),
      { wrapper: makeWrapper(queryClient) },
    );
    await result.current.mutateAsync({ transactionId: "tx-xyz" });

    expect(
      queryClient.getQueryState(ledgersQueryKey("uid-123"))?.isInvalidated,
    ).toBe(true);
  });

  it("rejects with an error when uid is empty", async () => {
    const spy = vi.spyOn(
      goalPurchaseService,
      "deleteTransactionAndGoalPurchase",
    );

    const { result } = renderHook(
      () => useDeleteTransaction("", "ledger-abc"),
      { wrapper: makeWrapper() },
    );

    result.current.mutate({ transactionId: "tx-xyz" });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(spy).not.toHaveBeenCalled();
  });

  it("rejects with an error when ledgerId is empty", async () => {
    const spy = vi.spyOn(
      goalPurchaseService,
      "deleteTransactionAndGoalPurchase",
    );

    const { result } = renderHook(() => useDeleteTransaction("uid-123", ""), {
      wrapper: makeWrapper(),
    });

    result.current.mutate({ transactionId: "tx-xyz" });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(spy).not.toHaveBeenCalled();
  });
});
