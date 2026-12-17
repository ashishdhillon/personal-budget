"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { invalidateLedgers } from "@/hooks/use-ledgers";
import {
  BudgetLedgerTransactionType,
  type NewBudgetLedgerTransaction,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import { createTransaction } from "@/services/transactions";

type DepositInput = Omit<NewBudgetLedgerTransaction, "type">;

export function useCreateDeposit(uid: string, ledgerId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: DepositInput) => {
      if (!uid || !ledgerId) {
        return Promise.reject(
          new Error("Cannot create transaction: missing uid or ledgerId"),
        );
      }
      return createTransaction(uid, ledgerId, {
        ...data,
        type: BudgetLedgerTransactionType.Deposit,
      });
    },
    onSuccess: () => {
      void invalidateLedgers(queryClient, uid);
    },
  });
}
