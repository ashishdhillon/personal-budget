import {
  dataExportFilename,
  DataExportTooLargeError,
} from "@/lib/data-export/format";
import { formatUtcFilenameTimestamp } from "@/lib/dates";
import { exportUserData } from "@/server/data/user-export";
import { withIdentity } from "@/server/http/with-identity";

/**
 * `GET /api/export` — the caller's whole data tree as a JSON file download.
 * Never cached: the body is one user's private data.
 */
export const GET = withIdentity(async (uid) => {
  const now = new Date();
  let text: string;
  try {
    ({ text } = await exportUserData(uid, now));
  } catch (error) {
    if (error instanceof DataExportTooLargeError) {
      return Response.json({ error: error.message }, { status: 413 });
    }
    throw error;
  }
  return new Response(text, {
    headers: {
      "Cache-Control": "no-store",
      // The server can't know the caller's zone, so this name is stamped in
      // UTC; the /profile button names its download in the user's local time.
      "Content-Disposition": `attachment; filename="${dataExportFilename(formatUtcFilenameTimestamp(now))}"`,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
});
