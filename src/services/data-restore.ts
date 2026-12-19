import type {
  DataExportProblem,
  UnstorableValue,
} from "@/lib/data-export/parse";
import { DataRestoreError } from "@/lib/data-export/restore-error";
import { resetUnreadableRecords } from "@/lib/firebase/unreadable-records";
import { fetchApi } from "@/services/api-fetch";

interface RestoreErrorBody {
  problem?: DataExportProblem;
  unstorable?: UnstorableValue;
}

/**
 * Sends an export file's text to `/api/restore`, which replaces all of the
 * signed-in user's data with it. The user is derived server-side from the
 * session cookie. The records counted as unreadable were in the replaced data,
 * so the count starts again. Rejects with a `DataRestoreError` saying why.
 */
export async function restoreDataExport(fileText: string): Promise<void> {
  const response = await fetchApi("/api/restore", {
    body: fileText,
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
  if (response.ok) {
    resetUnreadableRecords();
    return;
  }
  if (response.status === 401) {
    throw new DataRestoreError("signed-out");
  }
  if (response.status === 413) {
    throw new DataRestoreError("too-large");
  }
  const body = await errorBody(response);
  throw new DataRestoreError(body.problem ?? "failed", body.unstorable);
}

async function errorBody(response: Response): Promise<RestoreErrorBody> {
  try {
    return (await response.json()) as RestoreErrorBody;
  } catch {
    return {};
  }
}
