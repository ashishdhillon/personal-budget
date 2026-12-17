import {
  noteUnreadableRecords,
  UNREADABLE_RECORDS_HEADER,
  unreadableRecordsGeneration,
} from "@/lib/firebase/unreadable-records";

/**
 * `fetch` for the app's own `/api` endpoints. Records the server couldn't read
 * for the response are counted, so the app shell can say some couldn't be
 * read. Client code calls the API through this (ESLint-enforced).
 */
export async function fetchApi(
  input: string,
  init?: RequestInit,
): Promise<Response> {
  const generation = unreadableRecordsGeneration();
  const response = await (init === undefined
    ? fetch(input)
    : fetch(input, init));
  const unreadable = response.headers.get(UNREADABLE_RECORDS_HEADER);
  if (unreadable !== null) noteUnreadableRecords(unreadable, generation);
  return response;
}
