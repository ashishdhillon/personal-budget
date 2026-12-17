import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useCreateTransaction } from "@/hooks/use-create-transaction";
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

function makeExpense(): BudgetLedgerTransaction {
  return {
    id: "tx-id",
    ledgerId: "ledger-abc",
    type: BudgetLedgerTransactionType.Expense,
    date: "2024-03-15",
    amount: 42.5,
    description: "Groceries",
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
  };
}

describe("useCreateTransaction", () => {
  describe("calls createTransaction with the uid, ledgerId, and expense data", () => {
    it("passes uid, ledgerId, and formatted expense to createTransaction", async () => {
      const spy = vi
        .spyOn(transactionsService, "createTransaction")
        .mockResolvedValue(makeExpense());

      const { result } = renderHook(
        () => useCreateTransaction("uid-123", "ledger-abc"),
        { wrapper: makeWrapper() },
      );

      await act(async () => {
        await result.current.addExpense({
          date: "2024-03-15",
          amount: 42.5,
          description: "Groceries",
        });
      });

      expect(spy).toHaveBeenCalledWith("uid-123", "ledger-abc", {
        type: BudgetLedgerTransactionType.Expense,
        date: "2024-03-15",
        amount: 42.5,
        description: "Groceries",
      });
    });
  });

  it("marks the user's ledgers list stale once the expense lands", async () => {
    vi.spyOn(transactionsService, "createTransaction").mockResolvedValue(
      makeExpense(),
    );
    const queryClient = makeQueryClient();
    queryClient.setQueryData(ledgersQueryKey("uid-123"), []);

    const { result } = renderHook(
      () => useCreateTransaction("uid-123", "ledger-abc"),
      { wrapper: makeWrapper(queryClient) },
    );
    await act(async () => {
      await result.current.addExpense({
        date: "2024-03-15",
        amount: 42.5,
        description: "Groceries",
      });
    });

    expect(
      queryClient.getQueryState(ledgersQueryKey("uid-123"))?.isInvalidated,
    ).toBe(true);
  });

  describe("throws when uid is empty", () => {
    it("throws and does not call createTransaction when uid is an empty string", async () => {
      const spy = vi.spyOn(transactionsService, "createTransaction");

      const { result } = renderHook(
        () => useCreateTransaction("", "ledger-abc"),
        { wrapper: makeWrapper() },
      );

      await expect(
        act(async () => {
          await result.current.addExpense({
            date: "2024-03-15",
            amount: 10,
            description: "Test",
          });
        }),
      ).rejects.toThrow("Cannot create transaction: missing uid or ledgerId");

      expect(spy).not.toHaveBeenCalled();
    });
  });
});
