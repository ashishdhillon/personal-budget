import { AsyncLocalStorage } from "node:async_hooks";

import {
  captureUnreadableRecords,
  setUnreadableRecordsRequest,
  UNREADABLE_RECORDS_HEADER,
  unreadableRecordsHeader,
  type UnreadableRecordsRequest,
} from "@/lib/firebase/unreadable-records";

const requests = new AsyncLocalStorage<UnreadableRecordsRequest>();

setUnreadableRecordsRequest(() => requests.getStore());

interface CollectedResult<T> {
  /** The keys of the records the work couldn't read. */
  keys: ReadonlySet<string>;
  result: T;
}

/**
 * Runs one request's or tool call's work for `uid`, collecting the records it
 * couldn't read, and reports them to Sentry as one event naming the user.
 */
export async function collectUnreadableRecords<T>(
  uid: string,
  work: () => Promise<T> | T,
): Promise<CollectedResult<T>> {
  const request: UnreadableRecordsRequest = { keys: new Set(), uid };
  const result = await requests.run(request, work);
  if (request.keys.size > 0) {
    captureUnreadableRecords(request.firstError, [...request.keys], uid);
  }
  return { keys: request.keys, result };
}

/**
 * Runs a request's handler while collecting the records it couldn't read, and
 * names them in the response's `UNREADABLE_RECORDS_HEADER`, so the browser
 * tells the user about records only the server read.
 */
export async function withUnreadableRecordsHeader(
  uid: string,
  handle: () => Promise<Response> | Response,
): Promise<Response> {
  const { keys, result: response } = await collectUnreadableRecords(
    uid,
    handle,
  );
  if (keys.size === 0) return response;
  const headers = new Headers(response.headers);
  headers.set(UNREADABLE_RECORDS_HEADER, unreadableRecordsHeader(keys));
  return new Response(response.body, {
    headers,
    status: response.status,
    statusText: response.statusText,
  });
}
