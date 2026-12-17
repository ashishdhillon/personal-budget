import {
  getDatabase,
  ref,
  runTransaction,
  type TransactionResult,
} from "firebase/database";

import { getClientApp } from "@/lib/firebase/client";
import type { StoredUserData } from "@/lib/user-data";

/**
 * Runs one transaction over all of a user's data, for a change that must
 * write several of its collections together. `update` gets what is stored
 * and returns the data to store, or `undefined` to write nothing. What it
 * returns replaces all of the user's data, so it spreads what it was given:
 * a collection it leaves out is deleted. It may run more than once, so it
 * decides afresh on every call.
 *
 * Nothing listens to a user's whole data, so a first pass may find nothing
 * cached and see `null`: that is handed back unchanged so Firebase retries
 * with what is stored, never given to `update`. The pass is never shown
 * locally (`applyLocally: false`): shown, it would briefly make every
 * listener under the user see their data as gone, and pages that wait for
 * their data would unmount, losing their state.
 */
export async function runUserDataTransaction(
  uid: string,
  update: (current: StoredUserData) => StoredUserData | undefined,
): Promise<TransactionResult> {
  return runTransaction(
    ref(getDatabase(getClientApp()), `users/${uid}`),
    (current: StoredUserData | null) =>
      current === null ? current : update(current),
    { applyLocally: false },
  );
}
