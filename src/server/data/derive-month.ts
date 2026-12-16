import type {
  InvestmentAccount,
  Posture,
} from "@/lib/firebase/schema/investments";
import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import { CASH_TIERS } from "@/lib/reconciliation/cash-tiers";
import type {
  LedgerMonthFigures,
  MonthBounds,
} from "@/lib/reconciliation/ledger-month-figures";
import { calculateReconciliation } from "@/lib/reconciliation/reconciliation-result";
import type { ReconciliationOutcome } from "@/lib/reconciliation/reconciliation-types";
import type { ReconciliationEntryValues } from "@/lib/reconciliation/save-reconciliation";
import {
  getReconciliationPosture,
  listInvestmentAccounts,
} from "@/server/data/investments";
import { listLedgerMonthFigures } from "@/server/data/ledger-figures";
import { getReconciliationSetup } from "@/server/data/reconciliation-setup";
import { getReconciliation } from "@/server/data/reconciliations";

/** A month's stored entries, worked through with today's setup. */
export interface DerivedMonth {
  /** There is at least one cash account to enter a balance for. */
  hasCashAccounts: boolean;
  holdings: InvestmentAccount[];
  ledgerFigures: LedgerMonthFigures[];
  outcome: ReconciliationOutcome;
  posture: Posture;
}

/** The month's stored entries as the engine takes them; blank if none. */
function storedEntries(
  stored: Reconciliation | undefined,
): ReconciliationEntryValues {
  return {
    accountBalances: stored?.accountBalances ?? {},
    alreadyInvestedThisMonth: stored?.alreadyInvestedThisMonth ?? 0,
    cardBalances: stored?.cardBalances ?? {},
    expenseAmounts: stored?.expenseAmounts ?? {},
    holdingBalances: stored?.holdingBalances ?? {},
  };
}

/**
 * Works out a month (a validated `YYYY-MM` and its bounds) from the entries
 * stored for it and today's setup: cash accounts, cards, expenses, holdings,
 * posture and the ledgers' figures for the month. It runs the same
 * `calculateReconciliation` that /reconcile runs in the browser. A stored
 * result is never read: a change to the setup shows at once, without saving
 * the month again.
 *
 * Fixed expenses count at their current amounts. /reconcile keeps a past
 * month's saved amounts instead, so for a past month the two can differ until
 * past months are kept as fixed history (PR D of #771). Investments asks only
 * for the current month.
 */
export async function deriveMonth(
  uid: string,
  month: string,
  bounds: MonthBounds,
): Promise<DerivedMonth> {
  const [holdings, ledgerFigures, posture, setup, stored] = await Promise.all([
    listInvestmentAccounts(uid),
    listLedgerMonthFigures(uid, bounds),
    getReconciliationPosture(uid),
    getReconciliationSetup(uid),
    getReconciliation(uid, month),
  ]);
  const outcome = calculateReconciliation({
    ...setup,
    ...storedEntries(stored),
    holdings,
    ledgers: ledgerFigures,
    posture,
  });
  return {
    hasCashAccounts: setup.accounts.some((a) => CASH_TIERS.has(a.tier)),
    holdings,
    ledgerFigures,
    outcome,
    posture,
  };
}
