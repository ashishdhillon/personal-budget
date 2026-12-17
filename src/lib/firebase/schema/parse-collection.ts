import { reportUnreadableRecord } from "@/lib/firebase/schema/unreadable-records";

/**
 * Map a Firebase collection snapshot (a record of `id -> raw entry`) into
 * validated domain objects, skipping any record that fails its Zod schema
 * instead of throwing.
 *
 * The `firebaseTo*()` converters call `Schema.parse()` and throw on malformed
 * data. That strictness is correct for a single record, but a collection read
 * should not let one bad entry crash the whole list. A skipped record is not
 * silent: it is reported (see `reportUnreadableRecord`) so it shows in Sentry
 * and the app tells the user that some records couldn't be read. The stored
 * record itself is left untouched.
 */
export function parseCollection<T>(
  data: Record<string, unknown>,
  convert: (id: string, entry: unknown) => T,
): T[] {
  const result: T[] = [];
  for (const [id, entry] of Object.entries(data)) {
    try {
      result.push(convert(id, entry));
    } catch (error) {
      reportUnreadableRecord(id, error);
    }
  }
  return result;
}
