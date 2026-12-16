import { parseIsoTimestamp } from "@/lib/dates";
import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import type { ReconciliationPatch } from "@/lib/reconciliation/reconciliation-patch";

/**
 * Client access to a month's reconciliation inputs through
 * `/api/reconciliations/{month}`. The user is derived server-side from the
 * session cookie. `month` is `YYYY-MM`.
 */

type ReconciliationJson = Omit<Reconciliation, "updatedAt"> & {
  updatedAt?: string;
};

function reconciliationUrl(month: string): string {
  return `/api/reconciliations/${encodeURIComponent(month)}`;
}

function fromJson({ updatedAt, ...rest }: ReconciliationJson): Reconciliation {
  return {
    ...rest,
    ...(updatedAt !== undefined
      ? { updatedAt: parseIsoTimestamp(updatedAt) }
      : {}),
  };
}

/**
 * The month's stored inputs, or `null` if none have been entered. The response
 * also carries the outcome derived on the server; /reconcile derives its own
 * from these inputs, so only the inputs are kept.
 */
export async function getReconciliation(
  month: string,
): Promise<Reconciliation | null> {
  const response = await fetch(reconciliationUrl(month));
  if (!response.ok) {
    throw new Error(
      `Reconciliation request failed: ${String(response.status)}`,
    );
  }
  const { reconciliation } = (await response.json()) as {
    reconciliation: ReconciliationJson | null;
  };
  return reconciliation === null ? null : fromJson(reconciliation);
}

/**
 * Writes the inputs named in `patch` to the month, `null` clearing one, and
 * returns the `updatedAt` stamped on it. With `keepalive`, the request
 * outlives the page, for a write flushed as it is closed.
 */
export async function patchReconciliation(
  month: string,
  patch: ReconciliationPatch,
  { keepalive = false }: { keepalive?: boolean } = {},
): Promise<Date> {
  const response = await fetch(reconciliationUrl(month), {
    body: JSON.stringify(patch),
    headers: { "Content-Type": "application/json" },
    keepalive,
    method: "PATCH",
  });
  if (!response.ok) {
    throw new Error(`Reconciliation update failed: ${String(response.status)}`);
  }
  const { updatedAt } = (await response.json()) as { updatedAt: string };
  return parseIsoTimestamp(updatedAt);
}
