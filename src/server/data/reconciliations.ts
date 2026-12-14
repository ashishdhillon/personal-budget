import { getAdminDatabase } from "@/lib/firebase/admin";
import {
  firebaseToReconciliation,
  type Reconciliation,
  reconciliationToFirebase,
} from "@/lib/firebase/schema/reconciliations";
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
  if (!snapshot.exists()) {
    return undefined;
  }
  // A malformed record reads as unsaved, so the month can still be reopened
  // and saving overwrites it, rather than locking the month behind an error.
  try {
    return firebaseToReconciliation(month, snapshot.val());
  } catch (error) {
    console.warn(
      `Ignoring malformed reconciliation "${month}": ${String(error)}`,
    );
    return undefined;
  }
}

/** Saves the month's reconciliation, replacing any saved before. */
export async function saveReconciliation(
  uid: string,
  month: string,
  input: SaveReconciliationInput,
  savedAt: Date,
): Promise<Reconciliation> {
  const reconciliation = { ...input, savedAt };
  await reconciliationRef(uid, month).set(
    reconciliationToFirebase(reconciliation),
  );
  return { ...reconciliation, month };
}
