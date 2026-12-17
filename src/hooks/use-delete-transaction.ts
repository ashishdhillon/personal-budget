"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { invalidateLedgers } from "@/hooks/use-ledgers";
import { deleteTransactionAndGoalPurchase } from "@/services/goal-purchase";

export function useDeleteTransaction(uid: string, ledgerId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (transactionId: string) => {
      if (!uid || !ledgerId) {
        throw new Error(
          "Cannot delete transaction: user is not authenticated or ledger id is missing",
        );
      }
      // A goal purchase linked to this expense goes with it.
      await deleteTransactionAndGoalPurchase(uid, ledgerId, transactionId);
    },
    onSuccess: () => {
      void invalidateLedgers(queryClient, uid);
    },
  });
}
