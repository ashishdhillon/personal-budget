import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useCreateTransaction } from "@/hooks/use-create-transaction";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import * as transactionsService from "@/services/transactions";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("useCreateTransaction", () => {
  describe("calls createTransaction with the uid, ledgerId, and expense data", () => {
    it("passes uid, ledgerId, and formatted expense to createTransaction", async () => {
      const spy = vi
        .spyOn(transactionsService, "createTransaction")
        .mockResolvedValue({
          id: "tx-id",
          ledgerId: "ledger-abc",
          type: BudgetLedgerTransactionType.Expense,
          date: "2024-03-15",
          amount: 42.5,
          description: "Groceries",
          createdAt: new Date("2026-01-01T12:00:00.000Z"),
          order: "V",
        });

      const { result } = renderHook(() =>
        useCreateTransaction("uid-123", "ledger-abc"),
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

  describe("throws when uid is empty", () => {
    it("throws and does not call createTransaction when uid is an empty string", async () => {
      const spy = vi.spyOn(transactionsService, "createTransaction");

      const { result } = renderHook(() =>
        useCreateTransaction("", "ledger-abc"),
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
