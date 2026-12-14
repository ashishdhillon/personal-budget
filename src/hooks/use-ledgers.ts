"use client";

import { useQuery } from "@tanstack/react-query";

import type { Ledger } from "@/lib/types";
import { getLedgers } from "@/services/ledgers";

export function useLedgers(uid: string) {
  const { data, isPending, error } = useQuery({
    queryKey: ["ledgers", uid],
    queryFn: () => getLedgers(),
    enabled: uid.length > 0,
  });

  const ledgers: Ledger[] = data ?? [];

  // Not react-query's own `isLoading`, which is false while a first load waits
  // for the network and would make "not loaded" look like "no ledgers".
  return { ledgers, isLoading: uid.length > 0 && isPending, error };
}
