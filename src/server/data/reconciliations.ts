import { formatIsoTimestamp } from "@/lib/dates";
import { getAdminDatabase } from "@/lib/firebase/admin";
import {
  firebaseToReconciliation,
  type Reconciliation,
} from "@/lib/firebase/schema/reconciliations";
import type { HoldingSnapshot } from "@/lib/reconciliation/current-allocation";
import {
  patchPaths,
  type ReconciliationPatch,
} from "@/lib/reconciliation/reconciliation-patch";

/**
 * Server-side reads and writes of monthly reconciliation inputs over the
 * Firebase Admin SDK, shared by the HTTP endpoint (UI) and, later, MCP tools.
 * Scoped to a `uid` derived once from a verified identity. `month` must be a
 * validated `YYYY-MM`.
 */

function reconciliationRef(uid: string, month: string) {
  return getAdminDatabase().ref(`users/${uid}/reconciliations/${month}`);
}

export async function getReconciliation(
  uid: string,
  month: string,
): Promise<Reconciliation | undefined> {
  const snapshot = await reconciliationRef(uid, month).get();
  return snapshot.exists()
    ? storedReconciliation(month, snapshot.val())
    : undefined;
}

/**
 * The holding balances entered for each month up to `month`, partly entered
 * months included, skipping months without any.
 */
export async function listHoldingSnapshots(
  uid: string,
  month: string,
): Promise<HoldingSnapshot[]> {
  const snapshot = await getAdminDatabase()
    .ref(`users/${uid}/reconciliations`)
    .orderByKey()
    .endAt(month)
    .get();
  if (!snapshot.exists()) return [];
  const records = snapshot.val() as Record<string, unknown>;
  return Object.entries(records).flatMap(([key, value]) => {
    const saved = storedReconciliation(key, value);
    return saved === undefined ||
      Object.keys(saved.holdingBalances).length === 0
      ? []
      : [{ holdingBalances: saved.holdingBalances, month: key }];
  });
}

// A malformed record reads as blank rather than locking the month behind an
// error. It stays blank until the record is cleared: writing single fields
// doesn't repair it.
function storedReconciliation(
  month: string,
  data: unknown,
): Reconciliation | undefined {
  try {
    return firebaseToReconciliation(month, data);
  } catch (error) {
    console.warn(
      `Ignoring malformed reconciliation "${month}": ${String(error)}`,
    );
    return undefined;
  }
}

/**
 * Writes the inputs named in `patch` to the month, as one multi-path update
 * stamped with `updatedAt`. Fields not named are left as they are, so the last
 * write to each field wins.
 */
export async function patchReconciliation(
  uid: string,
  month: string,
  patch: ReconciliationPatch,
  updatedAt: Date,
): Promise<void> {
  await reconciliationRef(uid, month).update({
    ...patchPaths(patch),
    updatedAt: formatIsoTimestamp(updatedAt),
  });
}
