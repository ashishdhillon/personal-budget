"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { invalidateLedgers, ledgersQueryKey } from "@/hooks/use-ledgers";
import type { CreateLedgerInput, Ledger } from "@/lib/types";
import { createLedger } from "@/services/ledgers";

export function useCreateLedger(uid: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateLedgerInput) => {
      if (!uid) {
        return Promise.reject(
          new Error("Cannot create ledger: user is not authenticated"),
        );
      }
      return createLedger(data);
    },
    onSuccess: async (ledger) => {
      // A list request already under way may predate the new ledger, and on a
      // first load invalidating would join it rather than start another.
      await queryClient.cancelQueries({ queryKey: ledgersQueryKey(uid) });
      // Add it to the cached list so its own page can show it before the
      // refetch lands.
      queryClient.setQueryData<Ledger[]>(ledgersQueryKey(uid), (ledgers) =>
        // A refetch that finished first may already include it.
        ledgers
          ? [...ledgers.filter(({ id }) => id !== ledger.id), ledger]
          : undefined,
      );
      void invalidateLedgers(queryClient, uid);
    },
  });
}
