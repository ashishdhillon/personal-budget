"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { SaveReconciliationInput } from "@/lib/reconciliation/save-reconciliation";
import { saveReconciliation } from "@/services/reconciliations";

import { savedReconciliationQueryKey } from "./use-saved-reconciliation";

/** Saves the month's reconciliation and caches it as the month's saved one. */
export function useSaveReconciliation(uid: string, month: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SaveReconciliationInput) => {
      if (!uid) {
        return Promise.reject(
          new Error("Cannot save reconciliation: user is not authenticated"),
        );
      }
      return saveReconciliation(month, input);
    },
    // A fetch of the month already in flight could land after the save and
    // replace it in the cache with the record from before the save.
    onMutate: () =>
      queryClient.cancelQueries({
        queryKey: savedReconciliationQueryKey(uid, month),
      }),
    onSuccess: (saved) => {
      queryClient.setQueryData(
        savedReconciliationQueryKey(uid, saved.month),
        saved,
      );
      // The Investments page shows the saved month. Clear its figures rather
      // than mark them stale, so it can't show the ones from before the save,
      // and load them again if the page is already open.
      void queryClient.resetQueries({ queryKey: ["investments-summary", uid] });
    },
  });
}
