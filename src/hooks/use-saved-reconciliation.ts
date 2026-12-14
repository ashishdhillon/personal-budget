"use client";

import { useQuery } from "@tanstack/react-query";

import { getReconciliation } from "@/services/reconciliations";

export function savedReconciliationQueryKey(uid: string, month: string) {
  return ["reconciliation", uid, month] as const;
}

/**
 * The month's saved reconciliation; `data` is `null` if it was never saved
 * (react-query rejects `undefined` query data).
 */
export function useSavedReconciliation(uid: string, month: string) {
  return useQuery({
    queryKey: savedReconciliationQueryKey(uid, month),
    queryFn: async () => (await getReconciliation(month)) ?? null,
    enabled: uid.length > 0,
  });
}
