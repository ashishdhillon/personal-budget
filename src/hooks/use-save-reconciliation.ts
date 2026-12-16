"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { savedReconciliationQueryKey } from "@/hooks/use-saved-reconciliation";
import type { SaveReconciliationInput } from "@/lib/reconciliation/save-reconciliation";
import { saveReconciliation } from "@/services/reconciliations";

export interface SaveReconciliationVariables {
  input: SaveReconciliationInput;
  /** When the copy being replaced was saved; absent if there was none. */
  replacesSavedAt: Date | undefined;
}

/** Saves the month's reconciliation and caches it as the month's saved one. */
export function useSaveReconciliation(uid: string, month: string) {
  const queryClient = useQueryClient();
  const queryKey = savedReconciliationQueryKey(uid, month);

  return useMutation({
    mutationFn: async ({
      input,
      replacesSavedAt,
    }: SaveReconciliationVariables) => {
      if (!uid) {
        throw new Error(
          "Cannot save reconciliation: user is not authenticated",
        );
      }
      return saveReconciliation(month, input, replacesSavedAt);
    },
    // The save may have been refused because the month was saved elsewhere, or
    // stored with its response lost. Either way, load what is saved now.
    onError: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
    // A fetch of the month already in flight could land after the save and
    // replace it in the cache with the record from before the save.
    onMutate: () => queryClient.cancelQueries({ queryKey }),
    onSuccess: async (saved) => {
      // A fetch that started during the save may hold the record from before it,
      // and would overwrite the saved one in the cache.
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(
        savedReconciliationQueryKey(uid, saved.month),
        saved,
      );
    },
    // The Investments page shows the saved month. Clear its figures rather than
    // mark them stale, so it can't show the ones from before the save, and load
    // them again if the page is already open. A failed save may be stored too.
    onSettled: () => {
      void queryClient.resetQueries({ queryKey: ["investments-summary", uid] });
    },
  });
}
