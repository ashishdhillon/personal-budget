import { getAdminDatabase } from "@/lib/firebase/admin";
import {
  firebaseToInvestmentAccount,
  type InvestmentAccount,
  type Posture,
} from "@/lib/firebase/schema/investments";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";
import { firebaseToUserSettings } from "@/lib/firebase/schema/user-settings";
import {
  computeInvestmentsSummary,
  type InvestmentsSummaryData,
} from "@/lib/reconciliation/investments-summary";
import type { MonthBounds } from "@/lib/reconciliation/ledger-month-figures";

import { listLedgerMonthFigures } from "./ledger-figures";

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
    snapshot.val() as Record<string, unknown>,
    firebaseToInvestmentAccount,
  );
}

/** The user's reconciliation posture; Balanced when unset or unknown. */
export async function getReconciliationPosture(uid: string): Promise<Posture> {
  const snapshot = await userRef(uid)
    .child("settings/reconciliationPosture")
    .get();
  const stored: unknown = snapshot.val();
  return firebaseToUserSettings({
    reconciliationPosture: typeof stored === "string" ? stored : undefined,
  }).reconciliationPosture;
}

/**
 * The Investments page's figures for a month: the investment accounts, each
 * ledger's month figures, the posture, and the engine's summary of them.
 * Actual account balances come from reconciliation snapshots, which are not
 * persisted yet, so margin and the holding split stay unavailable until then.
 */
export async function getInvestmentsSummary(
  uid: string,
  bounds: MonthBounds,
): Promise<InvestmentsSummaryData> {
  const [accounts, ledgerFigures, posture] = await Promise.all([
    listInvestmentAccounts(uid),
    listLedgerMonthFigures(uid, bounds),
    getReconciliationPosture(uid),
  ]);
  return {
    accounts,
    ledgerFigures,
    posture,
    summary: computeInvestmentsSummary({
      accountBalances: undefined,
      accounts,
      ledgerFigures,
      posture,
    }),
  };
}
