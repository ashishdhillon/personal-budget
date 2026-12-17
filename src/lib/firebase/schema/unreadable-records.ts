import * as Sentry from "@sentry/nextjs";
import { z } from "zod";

/**
 * Records that exist in Firebase but fail their schema. They are never deleted
 * or overwritten: the read skips them, reports them once to Sentry, and counts
 * them so the app can tell the user some data is hidden.
 *
 * Only the record's key and the converter's error are reported, never the
 * record's contents, which hold the user's financial data.
 *
 * The browser's count covers the records it read itself and those the server
 * read for it: an `/api` response names the server's in the
 * `UNREADABLE_RECORDS_HEADER` header, which `fetchApi` passes to
 * `noteUnreadableRecords`.
 */

export const UNREADABLE_RECORDS_HEADER = "x-unreadable-records";

const reported = new Set<string>();
const counted = new Set<string>();
const listeners = new Set<() => void>();

/** What the server collects while it handles one request. */
export interface UnreadableRecordsRequest {
  /** The keys of the records it couldn't read, for the response header. */
  keys: Set<string>;
  /** The signed-in user the request is for. */
  uid: string;
}

// See `src/server/http/unreadable-records-scope.ts`.
let currentRequest: () => UnreadableRecordsRequest | undefined = () =>
  undefined;

/** Sets how to find the request being handled. Server only. */
export function setUnreadableRecordsRequest(
  current: () => UnreadableRecordsRequest | undefined,
): void {
  currentRequest = current;
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function notify(): void {
  for (const listener of listeners) listener();
}

function count(keys: readonly string[]): void {
  const before = counted.size;
  for (const key of keys) counted.add(key);
  if (counted.size !== before) notify();
}

/**
 * Report a record that couldn't be read. `key` names it: its push key, or a
 * path such as `reconciliations/2026-12` where the key alone is not unique.
 */
export function reportUnreadableRecord(key: string, error: unknown): void {
  const request = currentRequest();
  if (request !== undefined) {
    // On the server, once per request: its process serves every user.
    if (request.keys.has(key)) return;
    request.keys.add(key);
  }
  if (isBrowser()) {
    count([key]);
    // A live subscription re-parses on every change; report each record once.
    if (reported.has(key)) return;
    reported.add(key);
  }
  console.warn(`Unreadable Firebase record "${key}" was skipped`, error);
  Sentry.captureException(error, {
    extra: { recordKey: key },
    tags: { dataIssue: "unreadable-record" },
    ...(request !== undefined ? { user: { id: request.uid } } : {}),
  });
}

const HeaderKeysSchema = z.array(z.string());

/**
 * Counts the records the server couldn't read for a response, from its
 * `UNREADABLE_RECORDS_HEADER`. The server has already reported them to Sentry.
 */
export function noteUnreadableRecords(header: string): void {
  try {
    const parsed = HeaderKeysSchema.safeParse(JSON.parse(header));
    if (parsed.success) count(parsed.data);
  } catch {
    // A malformed header names no records.
  }
}

/** How many distinct unreadable records this browser has met; 0 on the server. */
export function getUnreadableRecordCount(): number {
  return counted.size;
}

/** Subscribe to changes in the count, for `useSyncExternalStore`. */
export function subscribeUnreadableRecords(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Forgets the records counted so far. */
export function resetUnreadableRecords(): void {
  reported.clear();
  counted.clear();
  notify();
}

let signedInUid: string | undefined;

/**
 * Tells the browser's store who is signed in. A different user starts from an
 * empty count, and Sentry events name the user, so a report can be traced to
 * the user's data. The uid is an opaque id, not financial data.
 */
export function setUnreadableRecordsUser(uid: string | undefined): void {
  if (uid === signedInUid) return;
  signedInUid = uid;
  Sentry.setUser(uid === undefined ? null : { id: uid });
  resetUnreadableRecords();
}
