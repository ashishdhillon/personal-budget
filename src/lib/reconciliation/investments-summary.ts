import type {
  InvestmentAccount,
  Posture,
} from "@/lib/firebase/schema/investments";

import { distributeInvestmentAllocation } from "./allocation-distribution";
import {
  type AccountSnapshot,
  calculateInvestmentMargin,
} from "./investment-margin";
import type { LedgerMonthFigures } from "./ledger-month-figures";
import {
  applyPostureAdjustment,
  postureCanUseMargin,
} from "./posture-recommendation";

export interface InvestmentsSummaryInput {
  /**
   * Actual investment-account balances, keyed by `InvestmentAccount` id, from
   * the latest reconciliation snapshot. Undefined until one exists.
   */
  accountBalances: AccountSnapshot[] | undefined;
  accounts: InvestmentAccount[];
  ledgerFigures: LedgerMonthFigures[];
  posture: Posture;
}

export interface HoldingSplitRow {
  accountId: string;
  accountName: string;
  amount: number;
}

export interface InvestmentsSummary {
  buysTotal: number;
  /** Undefined without account balances; empty when the month is not a buy. */
  holdingSplit: HoldingSplitRow[] | undefined;
  /** Actual minus theoretical invested; undefined without account balances. */
  margin: number | undefined;
  /**
   * The posture would adjust this month's recommendation by margin, but margin
   * is unknown until account balances exist.
   */
  marginPending: boolean;
  /** This month's net buy (positive) or sell (negative), posture-adjusted. */
  recommendedAmount: number;
  sellsTotal: number;
  totalInvested: number;
}

/** The Investments page's inputs and the summary computed from them. */
export interface InvestmentsSummaryData {
  accounts: InvestmentAccount[];
  ledgerFigures: LedgerMonthFigures[];
  posture: Posture;
  summary: InvestmentsSummary;
}

const toCents = (amount: number) => Math.round(amount * 100) / 100;

/**
 * Composes the reconciliation engine into the Investments page's figures from
 * the ledgers' monthly figures: aggregate buys and sells, the
 * posture-adjusted recommendation and, once actual account balances are known,
 * the margin and how a buy splits across investment accounts.
 *
 * `aggregateMonthlyInvestmentTargets` is not used: ledgers carry no account
 * id, so targets are summed across all ledgers. Nor is
 * `calculateAdjustedInvestmentRecommendation`: nothing records what was
 * already invested this month.
 */
export function computeInvestmentsSummary({
  accountBalances,
  accounts,
  ledgerFigures,
  posture,
}: InvestmentsSummaryInput): InvestmentsSummary {
  const sum = (values: number[]) =>
    toCents(values.reduce((total, value) => total + value, 0));
  const targets = ledgerFigures.map((f) => f.monthlyInvestmentTarget);
  const totalInvested = sum(ledgerFigures.map((f) => f.investmentBalance));
  const buysTotal = sum(targets.filter((t) => t > 0));
  const sellsTotal = sum(targets.filter((t) => t < 0).map((t) => -t));

  const margin =
    accountBalances === undefined
      ? undefined
      : toCents(
          calculateInvestmentMargin({
            accountSnapshots: accountBalances,
            ledgerInvestmentPortions: ledgerFigures.map((f) => ({
              investmentBalance: f.investmentBalance,
              ledgerId: f.ledgerId,
            })),
          }).margin,
        );

  const baseRecommendation = toCents(buysTotal - sellsTotal);
  const recommendedAmount = toCents(
    applyPostureAdjustment({
      baseRecommendation,
      margin: margin ?? 0,
      posture,
    }),
  );

  const nameById = new Map(accounts.map((a) => [a.id, a.name]));
  const balanceById = new Map(
    accountBalances?.map((b) => [b.accountId, b.balance]),
  );
  const holdingSplit =
    accountBalances === undefined
      ? undefined
      : recommendedAmount <= 0
        ? []
        : distributeInvestmentAllocation(
            accounts.map((account) => ({
              accountId: account.id,
              currentBalance: balanceById.get(account.id) ?? 0,
              targetPercent: account.targetPercent,
            })),
            recommendedAmount,
          ).map(({ accountId, allocatedAmount }) => ({
            accountId,
            accountName: nameById.get(accountId) ?? accountId,
            amount: toCents(allocatedAmount),
          }));

  return {
    buysTotal,
    holdingSplit,
    margin,
    marginPending:
      margin === undefined &&
      postureCanUseMargin({ baseRecommendation, posture }),
    recommendedAmount,
    sellsTotal,
    totalInvested,
  };
}
