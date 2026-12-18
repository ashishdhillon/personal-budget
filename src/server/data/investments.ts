import { getAdminDatabase } from "@/lib/firebase/admin";
import {
  firebaseToInvestmentAccount,
  type InvestmentAccount,
  type Posture,
} from "@/lib/firebase/schema/investments";
import {
  parseCollection,
  storedCollection,
} from "@/lib/firebase/schema/parse-collection";
import { firebaseToUserSettings } from "@/lib/firebase/schema/user-settings";

/**
 * Server-side investments data access over the Firebase Admin SDK, shared by
 * the HTTP endpoints (UI) and, later, MCP tools. Every function is scoped to a
 * `uid` derived from a verified identity.
 */

function userRef(uid: string) {
  return getAdminDatabase().ref(`users/${uid}`);
}

export async function listInvestmentAccounts(
  uid: string,
): Promise<InvestmentAccount[]> {
  const snapshot = await userRef(uid).child("investmentAccounts").get();
  if (!snapshot.exists()) {
    return [];
  }
  return parseCollection(
    storedCollection("investmentAccounts", snapshot.val()),
    firebaseToInvestmentAccount,
  );
}

/** The user's reconciliation posture; Balanced when unset or unknown. */
export async function getReconciliationPosture(uid: string): Promise<Posture> {
  const snapshot = await userRef(uid).child("settings").get();
  const settings = snapshot.exists()
    ? storedCollection("settings", snapshot.val())
    : {};
  return firebaseToUserSettings({
    reconciliationPosture: settings["reconciliationPosture"],
  }).reconciliationPosture;
}
