import * as Sentry from "@sentry/nextjs";

/**
 * Records that exist in Firebase but fail their schema. They are never deleted
 * or overwritten: the read skips them, reports them once to Sentry, and (in the
 * browser) counts them so the app can tell the user some data is hidden.
 *
 * Only the record's key and the converter's error are reported, never the
 * record's contents, which hold the user's financial data.
 */

const reported = new Set<string>();
const listeners = new Set<() => void>();

/**
 * Report a record that couldn't be read. `key` names it: its push key, or a
 * path such as `reconciliations/2026-12` where the key alone is not unique.
 */
export function reportUnreadableRecord(key: string, error: unknown): void {
  // A live subscription re-parses on every change; report each record once.
  if (reported.has(key)) return;
  reported.add(key);
  console.warn(`Unreadable Firebase record "${key}" was skipped`, error);
  Sentry.captureException(error, {
    extra: { recordKey: key },
    tags: { dataIssue: "unreadable-record" },
  });
  for (const listener of listeners) listener();
}

/**
 * How many distinct unreadable records this process has met. In the browser
 * that is the signed-in user's; the server's count is never shown.
 */
export function getUnreadableRecordCount(): number {
  return reported.size;
}

/** Subscribe to changes in the count, for `useSyncExternalStore`. */
export function subscribeUnreadableRecords(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Forget every reported record. For tests only. */
export function resetUnreadableRecords(): void {
  reported.clear();
}
