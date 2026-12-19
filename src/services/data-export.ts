import {
  dataExportFilename,
  DataExportTooLargeError,
} from "@/lib/data-export/format";
import { formatLocalFilenameTimestamp } from "@/lib/dates";
import { fetchApi } from "@/services/api-fetch";

const REVOKE_DELAY_MS = 60_000;

/**
 * Downloads the signed-in user's data export from `/api/export` as a file
 * named for the user's local date and time, and resolves to that file name. The user
 * is derived server-side from the session cookie. Rejects with
 * `DataExportTooLargeError` when the export is too large to serve.
 */
export async function downloadDataExport(): Promise<string> {
  const response = await fetchApi("/api/export", { cache: "no-store" });
  if (response.status === 413) {
    throw new DataExportTooLargeError();
  }
  if (!response.ok) {
    throw new Error(`Export request failed: ${String(response.status)}`);
  }
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  const filename = dataExportFilename(formatLocalFilenameTimestamp(new Date()));
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Some browsers start the download after click() returns, so the URL must
  // outlive this task.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, REVOKE_DELAY_MS);
  return filename;
}
