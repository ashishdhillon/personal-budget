import { parseIsoTimestamp } from "@/lib/dates";
import type { ClosedMonth } from "@/lib/firebase/schema/closed-months";
import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import { MonthClosedError } from "@/lib/reconciliation/month-closed-error";
import type { ReconciliationPatch } from "@/lib/reconciliation/reconciliation-patch";
import { fetchApi } from "@/services/api-fetch";

/**
 * Client access to a month's reconciliation inputs through
 * `/api/reconciliations/{month}`. The user is derived server-side from the
 * session cookie. `month` is `YYYY-MM`.
 */

type ClosedMonthJson = Omit<ClosedMonth, "closedAt"> & { closedAt: string };

type ReconciliationJson = Omit<Reconciliation, "closed" | "updatedAt"> & {
  closed?: ClosedMonthJson;
  updatedAt?: string;
};

function reconciliationUrl(month: string): string {
  return `/api/reconciliations/${encodeURIComponent(month)}`;
}

function fromJson({
  closed,
  updatedAt,
  ...rest
}: ReconciliationJson): Reconciliation {
  return {
    ...rest,
    ...(closed !== undefined
      ? {
          closed: { ...closed, closedAt: parseIsoTimestamp(closed.closedAt) },
        }
      : {}),
    ...(updatedAt !== undefined
      ? { updatedAt: parseIsoTimestamp(updatedAt) }
      : {}),
  };
}

/**
 * The month's stored inputs, with its `closed` snapshot once it has closed, or
 * `null` if none have been entered. The server closes every month that has
 * ended first. The response also carries the outcome derived on the server;
 * /reconcile derives its own from these inputs, so only the inputs are kept.
 */
export async function getReconciliation(
  month: string,
): Promise<Reconciliation | null> {
  return (await getReconciliationStatus(month)).reconciliation;
}

/** A month's stored inputs, and whether it has ended by the server's clock. */
export interface ReconciliationStatus {
  hasEnded: boolean;
  reconciliation: Reconciliation | null;
}

/**
 * Reads the month through the server, which closes every month that has
 * ended first, and says whether the month itself has ended by its clock.
 */
export async function getReconciliationStatus(
  month: string,
): Promise<ReconciliationStatus> {
  const response = await fetchApi(reconciliationUrl(month));
  if (!response.ok) {
    throw new Error(
      `Reconciliation request failed: ${String(response.status)}`,
    );
  }
  const { hasEnded, reconciliation } = (await response.json()) as {
    hasEnded: boolean;
    reconciliation: ReconciliationJson | null;
  };
  return {
    hasEnded,
    reconciliation: reconciliation === null ? null : fromJson(reconciliation),
  };
}

/**
 * Writes the inputs named in `patch` to the month, `null` clearing one, and
 * returns the `updatedAt` stamped on it. With `keepalive`, the request
 * outlives the page, for a write flushed as it is closed. Throws
 * `MonthClosedError` if the month is closed.
 */
export async function patchReconciliation(
  month: string,
  patch: ReconciliationPatch,
  { keepalive = false }: { keepalive?: boolean } = {},
): Promise<Date> {
  const response = await fetchApi(reconciliationUrl(month), {
    body: JSON.stringify(patch),
    headers: { "Content-Type": "application/json" },
    keepalive,
    method: "PATCH",
  });
  if (response.status === 409) {
    throw new MonthClosedError(month);
  }
  if (!response.ok) {
    throw new Error(`Reconciliation update failed: ${String(response.status)}`);
  }
  const { updatedAt } = (await response.json()) as { updatedAt: string };
  return parseIsoTimestamp(updatedAt);
}
