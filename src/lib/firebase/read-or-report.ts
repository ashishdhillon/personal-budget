import { reportUnreadableRecord } from "@/lib/firebase/unreadable-records";

/**
 * What `convert` makes of a stored record, or `undefined` when it throws: a
 * record that can't be read is never dropped silently, so it is reported
 * under `key` (see `reportUnreadableRecord`). Every read that carries on
 * without a bad record goes through here. Don't call it while rendering: the
 * report updates the app's notice.
 */
export function readOrReport<T>(key: string, convert: () => T): T | undefined {
  try {
    return convert();
  } catch (error) {
    reportUnreadableRecord(key, error);
    return undefined;
  }
}
