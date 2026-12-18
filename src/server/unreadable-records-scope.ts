import { AsyncLocalStorage } from "node:async_hooks";

import {
  captureUnreadableRecords,
  reportUnreadableRecord,
  setUnreadableRecordsRequest,
  type UnreadableRecordsRequest,
} from "@/lib/firebase/unreadable-records";

// The scope follows the request's own async chain. A record reported from an
// SDK callback (a firebase-admin transaction's update function, an event
// listener) may run in another request's context, so server code parses
// records only in the request's own code, never inside such a callback, and
// awaits that code before it returns: a record reported after the request ends
// is collected too late to be reported or named in the header.
const requests = new AsyncLocalStorage<UnreadableRecordsRequest>();

setUnreadableRecordsRequest(() => requests.getStore());

/** How long this server instance waits before reporting the same record again. */
export const REPORT_INTERVAL_MS = 60 * 60 * 1000;
const MAX_REMEMBERED = 10_000;

// When each user's record was last reported, keyed by uid and record key. The
// browser re-fetches often, and a broken record would otherwise be sent to
// Sentry on every request.
const lastReported = new Map<string, number>();

function keysDueForReport(uid: string, keys: Iterable<string>): string[] {
  const now = Date.now();
  if (lastReported.size > MAX_REMEMBERED) lastReported.clear();
  const due: string[] = [];
  for (const key of keys) {
    const id = `${uid}\u0000${key}`;
    const last = lastReported.get(id);
    if (last !== undefined && now - last < REPORT_INTERVAL_MS) continue;
    lastReported.set(id, now);
    due.push(key);
  }
  return due;
}

interface CollectedResult<T> {
  /** The keys of the records the work couldn't read. */
  keys: ReadonlySet<string>;
  result: T;
}

/**
 * Runs part of a request's work for `uid` and says which records that part
 * couldn't read, so it can refuse to store a result worked out without them.
 * They still count as the request's: it reports and names them as usual.
 */
export async function findUnreadableRecords<T>(
  uid: string,
  work: () => Promise<T> | T,
): Promise<CollectedResult<T>> {
  const part: UnreadableRecordsRequest = { errors: new Map(), uid };
  try {
    const result = await requests.run(part, work);
    return { keys: new Set(part.errors.keys()), result };
  } finally {
    // Back in the request's own scope, so this reports to the request.
    for (const [key, error] of part.errors) reportUnreadableRecord(key, error);
  }
}

/**
 * Runs one request's or tool call's work for `uid`, collecting the records it
 * couldn't read, and reports them to Sentry as one event naming the user, even
 * when the work throws. A record already reported for the user within
 * `REPORT_INTERVAL_MS` is not reported again, though it is still collected.
 */
export async function collectUnreadableRecords<T>(
  uid: string,
  work: () => Promise<T> | T,
): Promise<CollectedResult<T>> {
  const request: UnreadableRecordsRequest = { errors: new Map(), uid };
  try {
    const result = await requests.run(request, work);
    return { keys: new Set(request.errors.keys()), result };
  } finally {
    const due = keysDueForReport(uid, request.errors.keys());
    // The event carries the error of the first record it names.
    const [firstDue] = due;
    if (firstDue !== undefined) {
      captureUnreadableRecords(request.errors.get(firstDue), due, uid);
    }
  }
}
