"use client";

import { type QueryClient, useQuery } from "@tanstack/react-query";

import type { Ledger } from "@/lib/types";
import { getLedgers } from "@/services/ledgers";

/** The cache key of a user's ledgers list, balances included. */
export function ledgersQueryKey(uid: string) {
  return ["ledgers", uid] as const;
}

/**
 * Refetch a user's ledgers. A change to any ledger's transactions changes its
 * balance in the list, so every transaction write calls this once it lands.
 * Callers don't wait for it: the pages that write also show the list's query,
 * so the refetch starts at once, and a slow or failing `/api/ledgers` (with
 * its retries) must not hold up the write.
 */
export function invalidateLedgers(
  queryClient: QueryClient,
  uid: string,
): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: ledgersQueryKey(uid) });
}

export function useLedgers(uid: string) {
  const { data, isPending, error } = useQuery({
    queryKey: ledgersQueryKey(uid),
    queryFn: () => getLedgers(),
    enabled: uid.length > 0,
  });

  const ledgers: Ledger[] = data ?? [];

  // Not react-query's own `isLoading`, which is false while a first load waits
  // for the network and would make "not loaded" look like "no ledgers".
  return { ledgers, isLoading: uid.length > 0 && isPending, error };
}
