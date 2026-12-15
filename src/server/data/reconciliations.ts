import { getAdminDatabase } from "@/lib/firebase/admin";
import {
  firebaseToReconciliation,
  type Reconciliation,
  reconciliationToFirebase,
} from "@/lib/firebase/schema/reconciliations";
import type { HoldingSnapshot } from "@/lib/reconciliation/current-allocation";
import type { SaveReconciliationInput } from "@/lib/reconciliation/save-reconciliation";

/**
 * Server-side reads and writes of saved monthly reconciliations over the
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
 * The holding balances saved for each month up to `month`, partial saves
 * included, skipping months saved without any.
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

// A malformed record reads as unsaved, so the month can still be reopened and
// saving overwrites it, rather than locking the month behind an error.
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

export interface SaveReconciliationOptions {
  /** When the copy being replaced was saved; absent if there was none. */
  replacesSavedAt: Date | undefined;
  savedAt: Date;
}

/**
 * Saves the month's reconciliation, replacing the copy saved at
 * `replacesSavedAt`. Returns `undefined`, saving nothing, if that is no longer
 * the month's saved copy.
 */
export async function saveReconciliation(
  uid: string,
  month: string,
  input: SaveReconciliationInput,
  { replacesSavedAt, savedAt }: SaveReconciliationOptions,
): Promise<Reconciliation | undefined> {
  const reconciliation = { ...input, savedAt };
  const replaceCopy = (current: unknown) => {
    const stored =
      current === null ? undefined : storedReconciliation(month, current);
    if (stored?.savedAt.getTime() === replacesSavedAt?.getTime()) {
      return reconciliationToFirebase(reconciliation);
    }
    // `null` can mean the record hasn't been read yet. Writing it back has the
    // database check it and, if there is a record, call this again with it.
    return current === null ? null : undefined;
  };
  // `false` keeps the values above to this call. By default, other reads on
  // this server would see them before the database has accepted them.
  const { committed, snapshot } = await reconciliationRef(
    uid,
    month,
  ).transaction(replaceCopy, undefined, false);
  return committed && snapshot.exists()
    ? { ...reconciliation, month }
    : undefined;
}
