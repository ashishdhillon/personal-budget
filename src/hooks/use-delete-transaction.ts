"use client";

import { useMutation } from "@tanstack/react-query";

import { deleteTransactionAndGoalPurchase } from "@/services/goal-purchase";

export function useDeleteTransaction(uid: string, ledgerId: string) {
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
  });
}
