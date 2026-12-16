import { toast } from "sonner";

import { SAVE_FAILURE_TOAST_COPY as COPY } from "@/components/reconcile/save-failure-toast.copy";
import { formatIsoMonthLong } from "@/lib/dates";

/**
 * Shows that `month` (`YYYY-MM`) has edits that couldn't be saved, with Retry,
 * and returns the toast's id. It stays until it is dismissed. Each showing
 * gets a new id: reusing one while Sonner still removes its toast (as it
 * does after Retry) would merge the new toast into the leaving one.
 */
export function showSaveFailureToast(
  month: string,
  onRetry: () => void,
): string | number {
  return toast.error(COPY.failed(formatIsoMonthLong(month)), {
    action: { label: COPY.retry, onClick: onRetry },
    closeButton: true,
    duration: Number.POSITIVE_INFINITY,
  });
}

/**
 * Takes away a failure toast, if it still shows. Sonner adds a toast on a
 * timeout but applies a dismissal on the next frame, so a toast dismissed in
 * the tick it was shown (as when a save fails while the page is leaving) can
 * be added after its dismissal and never go. Dismissing on a later timeout
 * keeps the two in order.
 */
export function dismissSaveFailureToast(id: string | number) {
  setTimeout(() => {
    toast.dismiss(id);
  }, 0);
}
