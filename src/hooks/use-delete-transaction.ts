"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { invalidateLedgers } from "@/hooks/use-ledgers";
import type { ClosedGoalPurchaseDelete } from "@/lib/transaction-delete";
import { deleteTransactionAndGoalPurchase } from "@/services/goal-purchase";

export interface TransactionDeleteRequest {
  transactionId: string;
  /** For a closed goal's purchase: what becomes of the goal. */
  closedGoal?: ClosedGoalPurchaseDelete;
}

export function useDeleteTransaction(uid: string, ledgerId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      transactionId,
      closedGoal,
    }: TransactionDeleteRequest) => {
      if (!uid || !ledgerId) {
        throw new Error(
          "Cannot delete transaction: user is not authenticated or ledger id is missing",
        );
      }
      // A goal purchase linked to this expense goes with it.
      await deleteTransactionAndGoalPurchase(
        uid,
        ledgerId,
        transactionId,
        closedGoal,
      );
    },
    onSuccess: () => {
      void invalidateLedgers(queryClient, uid);
    },
  });
}
