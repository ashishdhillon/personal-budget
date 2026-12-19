import * as Sentry from "@sentry/nextjs";
import { z } from "zod";

/**
 * Records that exist in Firebase but fail their schema. Reading one never
 * deletes or changes it: the read skips it, reports it to Sentry, and counts it
 * so the app can say some of the user's data couldn't be read.
 *
 * Only record keys and the converter's error are reported, never a record's
 * contents, which hold the user's financial data.
 *
 * The browser's count covers the records it read itself and those the server
 * read for it: an `/api` response names the server's in its
 * `UNREADABLE_RECORDS_HEADER`, which `fetchApi` passes to
 * `noteUnreadableRecords`. The count lasts for the session: a record that
 * becomes readable again still counts until a reload, a restore from an export,
 * or another user signs in.
 */

export const UNREADABLE_RECORDS_HEADER = "x-unreadable-records";

/** The most keys one Sentry event, response header or log line names. */
export const MAX_NAMED_KEYS = 50;

// A shape change can break every record of a kind at once; past this many
// events a browser session stops sending them (it still counts the records).
const MAX_BROWSER_REPORTS = 20;

/** What the server collects while it handles one request or tool call. */
export interface UnreadableRecordsRequest {
  /** Each record it couldn't read, by key, with the first error it met. */
  errors: Map<string, unknown>;
  /** The request this is part of, which collects the same records. */
  parent?: UnreadableRecordsRequest;
  /** The signed-in user the request is for. */
  uid: string;
}

// See `src/server/unreadable-records-scope.ts`.
let currentRequest: () => UnreadableRecordsRequest | undefined = () =>
  undefined;

/** Sets how to find the request being handled. Server only. */
export function setUnreadableRecordsRequest(
  current: () => UnreadableRecordsRequest | undefined,
): void {
  currentRequest = current;
}

// Records that Sentry already has, whether the browser or the server sent them.
const reported = new Set<string>();
// The events this browser sent, which `MAX_BROWSER_REPORTS` limits.
let browserReportCount = 0;
const counted = new Set<string>();
// The most unreadable records one server response counted. Its header names at
// most `MAX_NAMED_KEYS` of them, and the browser may count the same records by
// key, so this is a lower bound for the total rather than an addition to it.
let serverReportedCount = 0;
let signedInUid: string | undefined;
let generation = 0;
const listeners = new Set<() => void>();

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function notify(): void {
  for (const listener of listeners) listener();
}

/**
 * Sends one Sentry event for records that couldn't be read, grouped under one
 * issue however many records or users it covers.
 *
 * Sentry drops an event whose message, stack and fingerprint match the one
 * before it, and a shape change fails many records with the same error, so the
 * message names the records and the user. `error` is quoted there rather than
 * set as the `cause`, which Sentry would compare in place of this message.
 */
export function captureUnreadableRecords(
  error: unknown,
  keys: readonly string[],
  uid?: string,
): void {
  const recordKeys = keys.slice(0, MAX_NAMED_KEYS);
  const message = `${String(keys.length)} unreadable Firebase record(s) skipped: ${recordKeys.join(", ")}`;
  console.warn(message, error);
  const report = new Error(
    `${message}${uid === undefined ? "" : ` (user ${uid})`}\n${error instanceof Error ? error.message : String(error)}`,
  );
  // Point at the converter that failed, not at this function.
  if (error instanceof Error && error.stack) report.stack = error.stack;
  Sentry.captureException(report, {
    extra: { recordCount: keys.length, recordKeys },
    fingerprint: ["unreadable-record"],
    tags: { dataIssue: "unreadable-record" },
    ...(uid !== undefined ? { user: { id: uid } } : {}),
  });
}

/**
 * Report a record that couldn't be read. `key` names it: its push key, or a
 * path such as `reconciliations/2026-12` where the key alone is not unique.
 */
export function reportUnreadableRecord(key: string, error: unknown): void {
  const request = currentRequest();
  if (request !== undefined) {
    // Reported once, for every record, when the request ends.
    let scope: UnreadableRecordsRequest | undefined = request;
    while (scope !== undefined) {
      if (!scope.errors.has(key)) scope.errors.set(key, error);
      scope = scope.parent;
    }
    return;
  }
  if (!isBrowser()) {
    captureUnreadableRecords(error, [key]);
    return;
  }
  if (!counted.has(key)) {
    counted.add(key);
    notify();
  }
  // A live subscription re-parses on every change; report each record once.
  if (reported.has(key) || browserReportCount >= MAX_BROWSER_REPORTS) return;
  reported.add(key);
  browserReportCount += 1;
  captureUnreadableRecords(error, [key], signedInUid);
}

const HeaderSchema = z.object({
  count: z.number().int().nonnegative(),
  keys: z.array(z.string()),
});

/**
 * The header naming a response's unreadable records: their count and at most
 * `MAX_NAMED_KEYS` keys, URI-encoded so any key fits in a header.
 */
export function unreadableRecordsHeader(keys: ReadonlySet<string>): string {
  return encodeURIComponent(
    JSON.stringify({
      count: keys.size,
      keys: [...keys].slice(0, MAX_NAMED_KEYS),
    }),
  );
}

/** The current generation of the count, which `noteUnreadableRecords` checks. */
export function unreadableRecordsGeneration(): number {
  return generation;
}

/**
 * Counts the records the server couldn't read for a response, from its
 * `UNREADABLE_RECORDS_HEADER`. The server has already reported them to Sentry.
 * A response to a request sent before the count was reset (another user signed
 * in) is ignored.
 */
export function noteUnreadableRecords(
  header: string,
  sentAtGeneration: number,
): void {
  if (sentAtGeneration !== generation) return;
  let parsed;
  try {
    parsed = HeaderSchema.safeParse(JSON.parse(decodeURIComponent(header)));
  } catch {
    return;
  }
  if (!parsed.success) return;
  const before = getUnreadableRecordCount();
  for (const key of parsed.data.keys) {
    counted.add(key);
    // The server has reported it; the browser needn't report it again.
    reported.add(key);
  }
  serverReportedCount = Math.max(serverReportedCount, parsed.data.count);
  if (getUnreadableRecordCount() !== before) notify();
}

/** How many distinct unreadable records this browser has met; 0 on the server. */
export function getUnreadableRecordCount(): number {
  return Math.max(counted.size, serverReportedCount);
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
  browserReportCount = 0;
  counted.clear();
  serverReportedCount = 0;
  generation += 1;
  notify();
}

/**
 * Tells the browser's store who is signed in. A different user starts from an
 * empty count; signing out keeps it, since the same user may return to reads
 * that are still cached and so never count again. The store's Sentry events
 * name the user, so a report can be traced to the user's data. The uid is an
 * opaque id, not financial data.
 */
export function setUnreadableRecordsUser(uid: string | undefined): void {
  if (uid === undefined || uid === signedInUid) return;
  signedInUid = uid;
  resetUnreadableRecords();
}
