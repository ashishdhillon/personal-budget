"use client";

import { useLiveBackedQuery } from "@/hooks/use-live-backed-query";
import {
  firebaseToReconciliation,
  type Reconciliation,
} from "@/lib/firebase/schema/reconciliations";
import { reportUnreadableRecord } from "@/lib/firebase/schema/unreadable-records";
import { getReconciliation } from "@/services/reconciliations";

// A malformed record reads as blank, as it does on the server, rather than
// locking the month behind an error.
function parseStored(month: string, data: unknown): Reconciliation | null {
  if (data === null) return null;
  try {
    return firebaseToReconciliation(month, data);
  } catch (error) {
    reportUnreadableRecord(`reconciliations/${month}`, error);
    return null;
  }
}

/**
 * The month's stored inputs, kept current as they are written here or
 * elsewhere: `null` if none have been entered, `undefined` while loading.
 */
export function useStoredReconciliation(uid: string, month: string) {
  return useLiveBackedQuery({
    load: () => getReconciliation(month),
    parse: (snapshot) => parseStored(month, snapshot.val()),
    path: uid ? `users/${uid}/reconciliations/${month}` : undefined,
    queryKey: ["reconciliation", uid, month],
  });
}
