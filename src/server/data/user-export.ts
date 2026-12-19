import {
  DATA_EXPORT_FORMAT,
  DATA_EXPORT_VERSION,
  type DataExport,
  DataExportTooLargeError,
  MAX_DATA_EXPORT_BYTES,
  measuredExportBytes,
  serializeDataExport,
} from "@/lib/data-export/format";
import { formatIsoTimestamp } from "@/lib/dates";
import { getAdminDatabase } from "@/lib/firebase/admin";
import { getSentryRelease } from "@/lib/sentry-release";
import type { StoredUserData } from "@/lib/user-data";
import { userRootPath } from "@/server/data/user-root";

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
  // eslint-disable-next-line local/no-unreported-read -- an export copies the data as stored, unreadable records included
  const data = (snapshot.val() ?? {}) as StoredUserData;
  const exported: DataExport = {
    format: DATA_EXPORT_FORMAT,
    version: DATA_EXPORT_VERSION,
    exportedAt: formatIsoTimestamp(now),
    appRelease: getSentryRelease(),
    data,
  };
  const text = serializeDataExport(exported);
  const bytes = measuredExportBytes(exported);
  if (bytes > MAX_DATA_EXPORT_BYTES) {
    throw new DataExportTooLargeError(bytes);
  }
  return { exported, text };
}
