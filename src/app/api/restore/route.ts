import { NextResponse } from "next/server";

import {
  isExportableAfterRestore,
  MAX_DATA_EXPORT_BYTES,
} from "@/lib/data-export/format";
import { parseDataExportText } from "@/lib/data-export/parse";
import { restoreUserData } from "@/server/data/user-restore";
import { withIdentity } from "@/server/http/with-identity";

/**
 * `POST /api/restore` — replaces the caller's whole data tree with an export
 * file's `data`, sent as the JSON request body. Requiring a JSON content
 * type keeps a cross-site form from posting here; the session cookie is
 * also `SameSite=strict`. A body that declares an oversized length is
 * refused before it is read; one that doesn't is measured once read, and the
 * platform caps it as well.
 */
export const POST = withIdentity(async (uid, request) => {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.startsWith("application/json")) {
    return NextResponse.json(
      { error: "Send the export as application/json" },
      { status: 415 },
    );
  }
  const declaredLength = Number(request.headers.get("content-length"));
  if (declaredLength > MAX_DATA_EXPORT_BYTES) {
    return tooLarge();
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_DATA_EXPORT_BYTES) {
    return tooLarge();
  }
  const parsed = parseDataExportText(text);
  if (!parsed.ok) {
    return NextResponse.json(
      {
        error: "The file can't be restored",
        problem: parsed.problem,
        ...(parsed.problem === "unstorable"
          ? { unstorable: parsed.unstorable }
          : {}),
      },
      { status: 400 },
    );
  }
  if (!isExportableAfterRestore(parsed.value)) {
    return tooLarge();
  }
  await restoreUserData(uid, parsed.value.data);
  return NextResponse.json({ exportedAt: parsed.value.exportedAt });
});

function tooLarge(): Response {
  return NextResponse.json(
    { error: "The file is too large to restore" },
    { status: 413 },
  );
}
