import { pickHoldingSnapshot } from "@/lib/reconciliation/current-allocation";
import {
  computeInvestmentsSummary,
  type InvestmentsSummaryData,
} from "@/lib/reconciliation/investments-summary";
import type { MonthBounds } from "@/lib/reconciliation/ledger-month-figures";
import { deriveMonth } from "@/server/data/derive-month";
import { listHoldingSnapshots } from "@/server/data/reconciliations";

/**
 * The Investments page's figures for a month (a validated `YYYY-MM`): the
 * investment accounts, the holding balances stored up to that month that their
 * current shares come from (see `pickHoldingSnapshot`), each ledger's month
 * figures, the posture, and the recommendation `deriveMonth` works out from
 * the month's entries and today's setup, or the one it closed with.
 */
export async function getInvestmentsSummary(
  uid: string,
  month: string,
  bounds: MonthBounds,
): Promise<InvestmentsSummaryData> {
  const [derived, holdingSnapshots] = await Promise.all([
    deriveMonth(uid, month, bounds, new Date()),
    listHoldingSnapshots(uid, month),
  ]);
  const {
    hasCashAccounts,
    holdings: accounts,
    ledgerFigures,
    outcome,
    posture,
    tradeByPosture,
  } = derived;
  return {
    accounts,
    holdingSnapshot: pickHoldingSnapshot(holdingSnapshots, accounts),
    ledgerFigures,
    posture,
    summary: computeInvestmentsSummary({
      accounts,
      hasCashAccounts,
      ledgerFigures,
      outcome,
      tradeByPosture,
    }),
  };
}
