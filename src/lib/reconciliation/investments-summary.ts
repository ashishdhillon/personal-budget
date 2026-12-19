import {
  type InvestmentAccount,
  Posture,
} from "@/lib/firebase/schema/investments";
import type { HoldingSnapshot } from "@/lib/reconciliation/current-allocation";
import type { LedgerMonthFigures } from "@/lib/reconciliation/ledger-month-figures";
import type { TradeBreakdown } from "@/lib/reconciliation/posture-recommendation";
import type { ReconciliationOutcome } from "@/lib/reconciliation/reconciliation-types";
import { toCents } from "@/lib/reconciliation/to-cents";

export interface InvestmentsSummaryInput {
  accounts: InvestmentAccount[];
  /** There is at least one cash account to enter a balance for. */
  hasCashAccounts: boolean;
  ledgerFigures: LedgerMonthFigures[];
  /** The month's outcome, derived from its stored entries and today's setup. */
  outcome: Pick<ReconciliationOutcome, "holdingsNeeded" | "result">;
  /** The trade the month would recommend under each posture. */
  tradeByPosture?: Record<Posture, number>;
}

/**
 * What the month needs before it has a recommendation: a cash account, a
 * holding for the ledgers' investment money, or this month's balances.
 */
export type MissingInput = "balances" | "cashAccounts" | "holdings";

/** What to set up or enter first, for a month that has no result yet. */
export function findMissingInput({
  hasCashAccounts,
  holdingsNeeded,
}: {
  hasCashAccounts: boolean;
  holdingsNeeded: boolean;
}): MissingInput {
  if (!hasCashAccounts) return "cashAccounts";
  return holdingsNeeded ? "holdings" : "balances";
}

/** Stands in for the recommendation until the month has what it needs. */
export interface MissingRecommendation {
  missing: MissingInput;
}

export interface HoldingSplitRow {
  accountId: string;
  accountName: string;
  amount: number;
}

/** What the month's entries and today's setup recommend. */
export interface Recommendation {
  /** How the buy splits across holdings; empty when the month is not a buy. */
  holdingSplit: HoldingSplitRow[];
  /** Still to buy (positive) or to sell (negative). */
  recommendedAmount: number;
  /** The figures the trade was worked out from. */
  trade: TradeBreakdown | undefined;
  /**
   * What each posture would recommend this month: to buy (+) or to sell (−),
   * to preview before choosing one.
   */
  tradeByPosture?: Record<Posture, number>;
}

export interface InvestmentsSummary {
  buysTotal: number;
  recommendation: Recommendation | MissingRecommendation;
  sellsTotal: number;
  totalInvested: number;
}

/** The Investments page's inputs and the summary computed from them. */
export interface InvestmentsSummaryData {
  accounts: InvestmentAccount[];
  /**
   * The latest stored holding balances, from which each holding's current
   * share is worked out; absent until a month has any.
   */
  holdingSnapshot?: HoldingSnapshot;
  ledgerFigures: LedgerMonthFigures[];
  posture: Posture;
  summary: InvestmentsSummary;
}

/**
 * The Investments page's figures: the ledgers' aggregate buys and sells, and
 * the recommendation from the month's outcome, or what it still needs. The
 * split names each holding from `accounts`, which the outcome was derived from.
 */
export function computeInvestmentsSummary({
  accounts,
  hasCashAccounts,
  ledgerFigures,
  outcome: { holdingsNeeded, result },
  tradeByPosture,
}: InvestmentsSummaryInput): InvestmentsSummary {
  const sum = (values: number[]) =>
    toCents(values.reduce((total, value) => total + value, 0));
  const targets = ledgerFigures.map((f) => f.monthlyInvestmentTarget);
  const nameById = new Map(accounts.map((a) => [a.id, a.name]));

  return {
    buysTotal: sum(targets.filter((t) => t > 0)),
    recommendation:
      result === undefined
        ? {
            missing: findMissingInput({ hasCashAccounts, holdingsNeeded }),
          }
        : {
            holdingSplit: result.holdingAllocations.flatMap(
              ({ accountId, allocatedAmount }) => {
                const accountName = nameById.get(accountId);
                return allocatedAmount > 0 && accountName !== undefined
                  ? [
                      {
                        accountId,
                        accountName,
                        amount: toCents(allocatedAmount),
                      },
                    ]
                  : [];
              },
            ),
            recommendedAmount: toCents(result.recommendedInvestment),
            trade: result.trade,
            ...(tradeByPosture && {
              tradeByPosture: {
                [Posture.Aggressive]: toCents(
                  tradeByPosture[Posture.Aggressive],
                ),
                [Posture.Balanced]: toCents(tradeByPosture[Posture.Balanced]),
                [Posture.Conservative]: toCents(
                  tradeByPosture[Posture.Conservative],
                ),
              },
            }),
          },
    sellsTotal: sum(targets.filter((t) => t < 0).map((t) => -t)),
    totalInvested: sum(ledgerFigures.map((f) => f.investmentBalance)),
  };
}
