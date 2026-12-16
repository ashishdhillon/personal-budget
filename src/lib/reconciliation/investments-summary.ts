import type {
  InvestmentAccount,
  Posture,
} from "@/lib/firebase/schema/investments";
import type { HoldingSnapshot } from "@/lib/reconciliation/current-allocation";
import type { LedgerMonthFigures } from "@/lib/reconciliation/ledger-month-figures";
import type { TradeBreakdown } from "@/lib/reconciliation/posture-recommendation";
import type { ReconciliationResult } from "@/lib/reconciliation/reconciliation-types";
import { toCents } from "@/lib/reconciliation/to-cents";

/**
 * How today's setup compares with the one a month was saved with: it gives a
 * different trade, margin or split, or it needs values that weren't entered.
 */
export type SetupChange = "different" | "incomplete";

/** A month's saved result, and how today's setup would change it, if it would. */
export interface SavedMonthResult {
  change: SetupChange | undefined;
  result: ReconciliationResult;
}

export interface InvestmentsSummaryInput {
  accounts: InvestmentAccount[];
  ledgerFigures: LedgerMonthFigures[];
  /** Undefined until the month is saved with a complete result. */
  saved: SavedMonthResult | undefined;
}

export interface HoldingSplitRow {
  accountId: string;
  /** Undefined when the holding has been deleted since. */
  accountName: string | undefined;
  amount: number;
}

/** What the month's saved reconciliation recommends. */
export interface SavedRecommendation {
  /** Undefined when today's setup would give these same figures. */
  change: SetupChange | undefined;
  /** How the buy splits across holdings; empty when the month is not a buy. */
  holdingSplit: HoldingSplitRow[];
  /** Still to buy (positive) or to sell (negative). */
  recommendedAmount: number;
  /**
   * The figures the trade was worked out from; absent on months saved before
   * they were stored.
   */
  trade: TradeBreakdown | undefined;
}

export interface InvestmentsSummary {
  buysTotal: number;
  /** Undefined until the month is saved with a complete result. */
  recommendation: SavedRecommendation | undefined;
  sellsTotal: number;
  totalInvested: number;
}

/** The Investments page's inputs and the summary computed from them. */
export interface InvestmentsSummaryData {
  accounts: InvestmentAccount[];
  /**
   * The latest saved holding balances, from which each holding's current
   * share is worked out; absent until a month is saved with any.
   */
  holdingSnapshot?: HoldingSnapshot;
  ledgerFigures: LedgerMonthFigures[];
  posture: Posture;
  summary: InvestmentsSummary;
}

/**
 * The Investments page's figures: the ledgers' aggregate buys and sells, and
 * the recommendation saved on Reconcile. The trade depends on cash, holdings'
 * balances and money already invested, so it is never worked out here: until
 * the month is saved, it isn't known.
 */
export function computeInvestmentsSummary({
  accounts,
  ledgerFigures,
  saved,
}: InvestmentsSummaryInput): InvestmentsSummary {
  const sum = (values: number[]) =>
    toCents(values.reduce((total, value) => total + value, 0));
  const targets = ledgerFigures.map((f) => f.monthlyInvestmentTarget);
  const nameById = new Map(accounts.map((a) => [a.id, a.name]));

  return {
    buysTotal: sum(targets.filter((t) => t > 0)),
    recommendation: saved && {
      change: saved.change,
      holdingSplit: saved.result.holdingAllocations
        .filter(({ allocatedAmount }) => allocatedAmount > 0)
        .map(({ accountId, allocatedAmount }) => ({
          accountId,
          accountName: nameById.get(accountId),
          amount: toCents(allocatedAmount),
        })),
      recommendedAmount: toCents(saved.result.recommendedInvestment),
      trade: saved.result.trade,
    },
    sellsTotal: sum(targets.filter((t) => t < 0).map((t) => -t)),
    totalInvested: sum(ledgerFigures.map((f) => f.investmentBalance)),
  };
}
