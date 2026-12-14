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
  return { ...rest, savedAt: new Date(savedAt) };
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

/** Saves the month's reconciliation, replacing any saved before. */
export async function saveReconciliation(
  month: string,
  input: SaveReconciliationInput,
): Promise<Reconciliation> {
  const response = await fetch(reconciliationUrl(month), {
    body: JSON.stringify(input),
    headers: { "Content-Type": "application/json" },
    method: "PUT",
  });
  if (!response.ok) {
    throw new Error(`Reconciliation save failed: ${String(response.status)}`);
  }
  const { reconciliation } = (await response.json()) as {
    reconciliation: ReconciliationJson;
  };
  return fromJson(reconciliation);
}
