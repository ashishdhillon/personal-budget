import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useCreateDeposit } from "@/hooks/use-create-deposit";
import { ledgersQueryKey } from "@/hooks/use-ledgers";
import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import * as transactionsService from "@/services/transactions";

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

function makeDeposit(): BudgetLedgerTransaction {
  return {
    id: "tx-id",
    ledgerId: "ledger-abc",
    type: BudgetLedgerTransactionType.Deposit,
    date: "2024-03-15",
    amount: 120,
    description: "Paycheck",
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
  };
}

const depositInput = {
  date: "2024-03-15",
  amount: 120,
  description: "Paycheck",
};

describe("useCreateDeposit", () => {
  it("creates a deposit on the ledger", async () => {
    const spy = vi
      .spyOn(transactionsService, "createTransaction")
      .mockResolvedValue(makeDeposit());

    const { result } = renderHook(
      () => useCreateDeposit("uid-123", "ledger-abc"),
      { wrapper: makeWrapper() },
    );
    await result.current.mutateAsync(depositInput);

    expect(spy).toHaveBeenCalledWith("uid-123", "ledger-abc", {
      ...depositInput,
      type: BudgetLedgerTransactionType.Deposit,
    });
  });

  it("marks the user's ledgers list stale once the deposit lands", async () => {
    vi.spyOn(transactionsService, "createTransaction").mockResolvedValue(
      makeDeposit(),
    );
    const queryClient = makeQueryClient();
    queryClient.setQueryData(ledgersQueryKey("uid-123"), []);

    const { result } = renderHook(
      () => useCreateDeposit("uid-123", "ledger-abc"),
      { wrapper: makeWrapper(queryClient) },
    );
    await result.current.mutateAsync(depositInput);

    expect(
      queryClient.getQueryState(ledgersQueryKey("uid-123"))?.isInvalidated,
    ).toBe(true);
  });

  it("rejects without writing when uid is empty", async () => {
    const spy = vi.spyOn(transactionsService, "createTransaction");

    const { result } = renderHook(() => useCreateDeposit("", "ledger-abc"), {
      wrapper: makeWrapper(),
    });

    result.current.mutate(depositInput);

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(spy).not.toHaveBeenCalled();
  });
});
