import { getAdminDatabase } from "@/lib/firebase/admin";
import {
  firebaseToInvestmentAccount,
  type InvestmentAccount,
  type Posture,
} from "@/lib/firebase/schema/investments";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";
import { firebaseToUserSettings } from "@/lib/firebase/schema/user-settings";
import { pickHoldingSnapshot } from "@/lib/reconciliation/current-allocation";
import {
  computeInvestmentsSummary,
  type InvestmentsSummaryData,
  type SetupChange,
} from "@/lib/reconciliation/investments-summary";
import type { MonthBounds } from "@/lib/reconciliation/ledger-month-figures";
import type { TradeBreakdown } from "@/lib/reconciliation/posture-recommendation";
import { calculateReconciliation } from "@/lib/reconciliation/reconciliation-result";
import type { ReconciliationResult } from "@/lib/reconciliation/reconciliation-types";
import { sameResult } from "@/lib/reconciliation/save-reconciliation";
import { listLedgerMonthFigures } from "@/server/data/ledger-figures";
import { getReconciliationSetup } from "@/server/data/reconciliation-setup";
import {
  getReconciliation,
  listHoldingSnapshots,
} from "@/server/data/reconciliations";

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
 * The trade's figures as the Investments page explains them: the cash gap is
 * shown only for Aggressive's sale rule, so it is otherwise taken as unchanged.
 */
function explainedTrade(
  today: TradeBreakdown | undefined,
  saved: TradeBreakdown,
): TradeBreakdown | undefined {
  return today && today.rule !== "aggressiveSale"
    ? { ...today, cashGap: saved.cashGap }
    : today;
}

/** Compares only the figures the Investments page shows. */
function setupChange(
  today: ReconciliationResult | undefined,
  saved: ReconciliationResult,
): SetupChange | undefined {
  if (today === undefined) return "incomplete";
  const { holdingAllocations, investmentMargin, recommendedInvestment, trade } =
    today;
  return sameResult(
    {
      ...saved,
      holdingAllocations,
      investmentMargin,
      recommendedInvestment,
      trade: saved.trade ? explainedTrade(trade, saved.trade) : undefined,
    },
    saved,
  )
    ? undefined
    : "different";
}

/**
 * The Investments page's figures for a month (a validated `YYYY-MM`): the
 * investment accounts, the holding balances saved up to that month that their
 * current shares come from (see `pickHoldingSnapshot`), each ledger's month
 * figures, the posture, and the result saved on Reconcile. The saved entries
 * are run through the engine with today's setup only to tell whether the
 * saved figures are out of date, which is right for the current month only: a
 * past month keeps its fixed expenses' saved amounts, and this doesn't.
 */
export async function getInvestmentsSummary(
  uid: string,
  month: string,
  bounds: MonthBounds,
): Promise<InvestmentsSummaryData> {
  const [accounts, holdingSnapshots, ledgerFigures, posture, reconciliation] =
    await Promise.all([
      listInvestmentAccounts(uid),
      listHoldingSnapshots(uid, month),
      listLedgerMonthFigures(uid, bounds),
      getReconciliationPosture(uid),
      getReconciliation(uid, month),
    ]);
  const result = reconciliation?.result;
  const today =
    result &&
    calculateReconciliation({
      ...reconciliation,
      ...(await getReconciliationSetup(uid)),
      holdings: accounts,
      ledgers: ledgerFigures,
      posture,
    }).result;
  return {
    accounts,
    holdingSnapshot: pickHoldingSnapshot(holdingSnapshots, accounts),
    ledgerFigures,
    posture,
    summary: computeInvestmentsSummary({
      accounts,
      ledgerFigures,
      saved: result && { change: setupChange(today, result), result },
    }),
  };
}
