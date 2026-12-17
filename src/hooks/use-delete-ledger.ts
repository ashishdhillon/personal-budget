"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { invalidateLedgers } from "@/hooks/use-ledgers";
import { deleteLedger } from "@/services/ledgers";

export function useDeleteLedger(uid: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => {
      if (!uid) {
        return Promise.reject(
          new Error("Cannot delete ledger: user is not authenticated"),
        );
      }
      return deleteLedger(id);
    },
    onSuccess: () => {
      void invalidateLedgers(queryClient, uid);
    },
  });
}
