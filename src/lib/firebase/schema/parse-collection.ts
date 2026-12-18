import { readOrReport } from "@/lib/firebase/read-or-report";
import { reportUnreadableRecord } from "@/lib/firebase/unreadable-records";

/**
 * Map the collection stored at `path` under the user's data (a record of
 * `id -> raw entry`) into validated domain objects, skipping any record that
 * fails its Zod schema instead of throwing. `value` is the stored value as it
 * is; nothing stored reads as empty.
 *
 * The `firebaseTo*()` converters call `Schema.parse()` and throw on malformed
 * data. That strictness is correct for a single record, but a collection read
 * should not let one bad entry crash the whole list. A skipped record is not
 * silent: it is reported (see `readOrReport`) so it shows in Sentry and the
 * app tells the user that some records couldn't be read. The stored record
 * itself is left untouched.
 */
export function parseCollection<T>(
  path: string,
  value: unknown,
  convert: (id: string, entry: unknown) => T,
): T[] {
  return readCollection(path, value, convert).records;
}

interface CollectionRead<T> {
  /** Something stored couldn't be read, so `records` leaves it out. */
  hasUnreadable: boolean;
  records: T[];
}

/**
 * `parseCollection` for a caller that must not act on an incomplete list, such
 * as one that stores or recommends an amount worked out from it: also says
 * whether anything was skipped.
 */
export function readCollection<T>(
  path: string,
  value: unknown,
  convert: (id: string, entry: unknown) => T,
): CollectionRead<T> {
  const entries = Object.entries(storedCollection(path, value));
  const records = entries.flatMap(([id, entry]) => {
    const record = readOrReport(id, () => convert(id, entry));
    return record === undefined ? [] : [record];
  });
  return {
    hasUnreadable: !isCollection(value) || records.length < entries.length,
    records,
  };
}

// Nothing stored is an empty collection.
function isCollection(value: unknown): boolean {
  return value === null || value === undefined || typeof value === "object";
}

/**
 * The raw entries of the collection stored at `path`, for a read
 * `parseCollection` doesn't fit, such as a collection of collections. A value
 * that isn't a collection would read as empty or character by character, so it
 * is reported as unreadable and reads as empty.
 */
export function storedCollection(
  path: string,
  value: unknown,
): Record<string, unknown> {
  if (value === null || value === undefined) return {};
  if (typeof value === "object") return value as Record<string, unknown>;
  reportUnreadableRecord(path, new Error("Expected a collection of records"));
  return {};
}
