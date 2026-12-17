import {
  UNREADABLE_RECORDS_HEADER,
  unreadableRecordsHeader,
} from "@/lib/firebase/unreadable-records";
import { collectUnreadableRecords } from "@/server/unreadable-records-scope";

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
