import {
  DATA_EXPORT_FORMAT,
  DATA_EXPORT_VERSION,
  type DataExport,
  DataExportTooLargeError,
  MAX_DATA_EXPORT_BYTES,
  serializeDataExport,
} from "@/lib/data-export/format";
import { formatIsoTimestamp } from "@/lib/dates";
import { getAdminDatabase } from "@/lib/firebase/admin";
import { getSentryRelease } from "@/lib/sentry-release";
import type { StoredUserData } from "@/lib/user-data";

/**
 * Whole-account data access over the Admin SDK, which bypasses the security
 * rules, so the uid is the only thing standing between a caller and another
 * user's data. It always comes from a verified identity, and is checked here
 * too: an empty uid would address `users/` itself, every user at once.
 */

const UNSAFE_KEY_CHARACTERS = /[.#$[\]/]/;

/** The path of the user's whole data tree, `users/${uid}`. */
export function userRootPath(uid: string): string {
  if (uid.length === 0 || UNSAFE_KEY_CHARACTERS.test(uid)) {
    throw new Error("Refusing a uid that is not a single database key");
  }
  return `users/${uid}`;
}

/**
 * Everything stored under `users/${uid}`, raw, as a downloadable export, with
 * its file text. Throws `DataExportTooLargeError` when the file would be too
 * large to serve.
 */
export async function exportUserData(
  uid: string,
  now: Date,
): Promise<{ exported: DataExport; text: string }> {
  const snapshot = await getAdminDatabase().ref(userRootPath(uid)).get();
  const data = (snapshot.val() ?? {}) as StoredUserData;
  const exported: DataExport = {
    format: DATA_EXPORT_FORMAT,
    version: DATA_EXPORT_VERSION,
    exportedAt: formatIsoTimestamp(now),
    appRelease: getSentryRelease(),
    data,
  };
  const text = serializeDataExport(exported);
  // The MCP tool sends the text as an escaped JSON string, which is larger
  // than the file, so measure that: one limit then covers both callers.
  const bytes = new TextEncoder().encode(JSON.stringify(text)).byteLength;
  if (bytes > MAX_DATA_EXPORT_BYTES) {
    throw new DataExportTooLargeError(bytes);
  }
  return { exported, text };
}
