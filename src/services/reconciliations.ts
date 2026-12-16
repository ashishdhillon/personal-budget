import { formatIsoTimestamp, parseIsoTimestamp } from "@/lib/dates";
import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import type { SaveReconciliationInput } from "@/lib/reconciliation/save-reconciliation";

/**
 * Client access to saved monthly reconciliations through
 * `/api/reconciliations/{month}`. The user is derived server-side from the
 * session cookie. `month` is `YYYY-MM`.
 */

type ReconciliationJson = Omit<Reconciliation, "savedAt"> & {
  savedAt: string;
};

function reconciliationUrl(month: string): string {
  return `/api/reconciliations/${encodeURIComponent(month)}`;
}

function fromJson({ savedAt, ...rest }: ReconciliationJson): Reconciliation {
  return { ...rest, savedAt: parseIsoTimestamp(savedAt) };
}

/** The month's saved reconciliation, or `undefined` if it was never saved. */
export async function getReconciliation(
  month: string,
): Promise<Reconciliation | undefined> {
  const response = await fetch(reconciliationUrl(month));
  if (response.status === 404) {
    return undefined;
  }
  if (!response.ok) {
    throw new Error(
      `Reconciliation request failed: ${String(response.status)}`,
    );
  }
  const { reconciliation } = (await response.json()) as {
    reconciliation: ReconciliationJson;
  };
  return fromJson(reconciliation);
}

/** The month was saved again after the copy a save would have replaced. */
export class ReconciliationConflictError extends Error {
  override name = "ReconciliationConflictError";
}

/**
 * Saves the month's reconciliation, replacing the copy saved at
 * `replacesSavedAt` (absent if it was never saved). Throws a
 * `ReconciliationConflictError` if the month has been saved again since.
 */
export async function saveReconciliation(
  month: string,
  input: SaveReconciliationInput,
  replacesSavedAt: Date | undefined,
): Promise<Reconciliation> {
  const response = await fetch(reconciliationUrl(month), {
    body: JSON.stringify({
      ...input,
      replacesSavedAt:
        replacesSavedAt === undefined
          ? null
          : formatIsoTimestamp(replacesSavedAt),
    }),
    headers: { "Content-Type": "application/json" },
    method: "PUT",
  });
  if (response.status === 409) {
    throw new ReconciliationConflictError(
      `Reconciliation for ${month} was saved again since it was loaded`,
    );
  }
  if (!response.ok) {
    throw new Error(`Reconciliation save failed: ${String(response.status)}`);
  }
  const { reconciliation } = (await response.json()) as {
    reconciliation: ReconciliationJson;
  };
  return fromJson(reconciliation);
}
