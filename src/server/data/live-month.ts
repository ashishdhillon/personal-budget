import {
  type InvestmentAccount,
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
import { storedEntries } from "@/lib/reconciliation/stored-entries";
import {
  getReconciliationPosture,
  listInvestmentAccounts,
} from "@/server/data/investments";
import { listLedgerMonthFigures } from "@/server/data/ledger-figures";
import {
  getReconciliationSetup,
  type ReconciliationSetup,
} from "@/server/data/reconciliation-setup";
import { getReconciliation } from "@/server/data/reconciliations";

/** A month's outcome and the figures it was worked out from. */
export interface DerivedMonth {
  /** There is at least one cash account to enter a balance for. */
  hasCashAccounts: boolean;
  holdings: InvestmentAccount[];
  /**
   * The month's stored inputs, and its `closed` snapshot once it has closed;
   * absent if none have been entered.
   */
  inputs: Reconciliation | undefined;
  ledgerFigures: LedgerMonthFigures[];
  outcome: ReconciliationOutcome;
  posture: Posture;
  /**
   * The trade the month would recommend under each posture: to buy (+) or to
   * sell (−). Absent while the month has no recommendation, and once it has
   * closed.
   */
  tradeByPosture?: Record<Posture, number>;
}

/** A month worked out live, with the setup it was worked out from. */
export interface LiveMonth extends DerivedMonth {
  setup: ReconciliationSetup;
}

/**
 * Works out a month (a validated `YYYY-MM` and its bounds) from the inputs
 * stored for it and today's setup: cash accounts, cards, expenses, holdings,
 * posture and the ledgers' figures for the month. It runs the same
 * `calculateReconciliation` that /reconcile runs in the browser over the same
 * inputs, so both show the same result, except that /reconcile gives none while a
 * holding can't be read (#926 covers this path). Nothing is stored: a change to an
 * input or to the setup shows at once.
 *
 * It works the month out under every posture, not only the chosen one, so
 * the posture picker can show what each would recommend. Each runs the whole
 * engine from the exact entries, so a posture's preview is the very trade it
 * recommends once chosen, to the cent.
 *
 * This is the month as it stands today, whether or not it has closed: read a
 * month through `deriveMonth`, which keeps a closed one as it closed.
 */
export async function deriveLiveMonth(
  uid: string,
  month: string,
  bounds: MonthBounds,
): Promise<LiveMonth> {
  const [holdings, ledgerFigures, posture, setup, stored] = await Promise.all([
    listInvestmentAccounts(uid),
    listLedgerMonthFigures(uid, bounds),
    getReconciliationPosture(uid),
    getReconciliationSetup(uid),
    getReconciliation(uid, month),
  ]);
  const outcomeUnder = (p: Posture) =>
    calculateReconciliation({
      ...setup,
      ...storedEntries(stored),
      holdings,
      ledgers: ledgerFigures,
      posture: p,
    });
  const outcomes: Record<Posture, ReconciliationOutcome> = {
    [Posture.Aggressive]: outcomeUnder(Posture.Aggressive),
    [Posture.Balanced]: outcomeUnder(Posture.Balanced),
    [Posture.Conservative]: outcomeUnder(Posture.Conservative),
  };
  const aggressive = outcomes[Posture.Aggressive].result;
  const balanced = outcomes[Posture.Balanced].result;
  const conservative = outcomes[Posture.Conservative].result;
  return {
    hasCashAccounts: setup.accounts.some((a) => CASH_TIERS.has(a.tier)),
    holdings,
    inputs: stored,
    ledgerFigures,
    outcome: outcomes[posture],
    posture,
    setup,
    ...(aggressive && balanced && conservative
      ? {
          tradeByPosture: {
            [Posture.Aggressive]: aggressive.recommendedInvestment,
            [Posture.Balanced]: balanced.recommendedInvestment,
            [Posture.Conservative]: conservative.recommendedInvestment,
          },
        }
      : {}),
  };
}
