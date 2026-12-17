import { AsyncLocalStorage } from "node:async_hooks";

import {
  setUnreadableRecordsRequest,
  UNREADABLE_RECORDS_HEADER,
  type UnreadableRecordsRequest,
} from "@/lib/firebase/schema/unreadable-records";

const requests = new AsyncLocalStorage<UnreadableRecordsRequest>();

setUnreadableRecordsRequest(() => requests.getStore());

/**
 * Runs a request's handler while collecting the records it couldn't read, and
 * names them in the response's `UNREADABLE_RECORDS_HEADER`, so the browser
 * tells the user about records only the server read.
 */
export async function withUnreadableRecordsHeader(
  uid: string,
  handle: () => Promise<Response> | Response,
): Promise<Response> {
  const keys = new Set<string>();
  const response = await requests.run({ keys, uid }, handle);
  if (keys.size === 0) return response;
  const headers = new Headers(response.headers);
  headers.set(UNREADABLE_RECORDS_HEADER, JSON.stringify([...keys]));
  return new Response(response.body, {
    headers,
    status: response.status,
    statusText: response.statusText,
  });
}
