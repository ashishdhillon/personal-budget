import { getDatabase, push, ref, remove, set, update } from "firebase/database";

import { getClientApp } from "@/lib/firebase/client";
import {
  type FirebaseReconciliationAccount,
  type ReconciliationAccount,
  reconciliationAccountToFirebase,
} from "@/lib/firebase/schema/reconciliation-accounts";
import { fetchApi } from "@/services/api-fetch";

function db() {
  return getDatabase(getClientApp());
}

function reconciliationAccountsRef(uid: string) {
  return ref(db(), `users/${uid}/reconciliationAccounts`);
}

function reconciliationAccountRef(uid: string, id: string) {
  return ref(db(), `users/${uid}/reconciliationAccounts/${id}`);
}

/**
 * Loads the caller's reconciliation accounts from the `/api/reconciliation-accounts`
 * endpoint, which reads through the shared server data layer. The
 * authenticated user comes from the session cookie, so this takes no `uid`.
 */
export async function getReconciliationAccounts(): Promise<
  ReconciliationAccount[]
> {
  const response = await fetchApi("/api/reconciliation-accounts");
  if (!response.ok) {
    throw new Error(
      `Reconciliation accounts request failed: ${String(response.status)}`,
    );
  }
  const body = (await response.json()) as { accounts: ReconciliationAccount[] };
  return body.accounts;
}

export async function createReconciliationAccount(
  uid: string,
  data: Omit<ReconciliationAccount, "id">,
): Promise<ReconciliationAccount> {
  const newRef = push(reconciliationAccountsRef(uid));
  if (!newRef.key) {
    throw new Error("Failed to generate reconciliation account key");
  }
  await set(newRef, reconciliationAccountToFirebase(data));
  return { id: newRef.key, ...data };
}

/** Updates the given fields. An undefined `targetFloat` removes the stored one. */
export async function updateReconciliationAccount(
  uid: string,
  id: string,
  data: Partial<Omit<ReconciliationAccount, "id">>,
): Promise<void> {
  const updates: Partial<Omit<FirebaseReconciliationAccount, "targetFloat">> & {
    targetFloat?: number | null;
  } = {};
  if (data.name !== undefined) {
    updates.name = data.name;
  }
  if (data.tier !== undefined) {
    updates.tier = data.tier;
  }
  if ("targetFloat" in data) {
    // RTDB deletes a key written as null.
    updates.targetFloat = data.targetFloat ?? null;
  }
  await update(reconciliationAccountRef(uid, id), updates);
}

export async function deleteReconciliationAccount(
  uid: string,
  id: string,
): Promise<void> {
  await remove(reconciliationAccountRef(uid, id));
}
