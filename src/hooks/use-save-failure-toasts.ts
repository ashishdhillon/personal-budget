"use client";

import { useEffect, useRef } from "react";

import {
  dismissSaveFailureToast,
  showSaveFailureToast,
} from "@/components/reconcile/save-failure-toast";

/**
 * Keeps one toast per month whose edits couldn't be saved. `failures` gives
 * each such month the numbers of its failed edits. A toast shows again only
 * for a failed edit it wasn't shown for, so one the user dismissed comes back
 * only for a new failure, and goes once the month has none. Leaving the page
 * takes them all away.
 */
export function useSaveFailureToasts(
  failures: Record<string, number[]>,
  retry: (month: string) => void,
) {
  // Each month's toast, and the failed edits it was shown for.
  const shown = useRef(
    new Map<string, { edits: number[]; id: string | number }>(),
  );

  useEffect(() => {
    for (const [month, edits] of Object.entries(failures)) {
      const current = shown.current.get(month);
      if (current && edits.every((edit) => current.edits.includes(edit))) {
        // Fewer failures than shown, such as one re-entered since: no new one.
        shown.current.set(month, { edits, id: current.id });
        continue;
      }
      if (current) dismissSaveFailureToast(current.id);
      const id = showSaveFailureToast(month, () => {
        retry(month);
      });
      shown.current.set(month, { edits, id });
    }
    for (const [month, { id }] of [...shown.current]) {
      if (month in failures) continue;
      shown.current.delete(month);
      dismissSaveFailureToast(id);
    }
  }, [failures, retry]);

  useEffect(() => {
    const toasts = shown.current;
    return () => {
      for (const { id } of toasts.values()) dismissSaveFailureToast(id);
      toasts.clear();
    };
  }, []);
}
