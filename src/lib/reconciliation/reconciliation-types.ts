import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import type {
  InvestmentAccount,
  Posture,
} from "@/lib/firebase/schema/investments";
import type { ReconciliationAccount } from "@/lib/firebase/schema/reconciliation-accounts";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import type { CardBalances } from "@/lib/firebase/schema/reconciliations";
import type { AllocationResult } from "@/lib/reconciliation/allocation-distribution";
import type { DataCompletenessResult } from "@/lib/reconciliation/data-completeness";
import type { LedgerMonthFigures } from "@/lib/reconciliation/ledger-month-figures";
import type { TradeBreakdown } from "@/lib/reconciliation/posture-recommendation";
import type { TierTargets } from "@/lib/reconciliation/tier-targets";
import type {
  TierCurrentBalances,
  TierTransfer,
} from "@/lib/reconciliation/tier-transfers";

/** One ledger's figures for the month, balances as of the month's end. */
export type ReconciliationLedgerFigures = Pick<
  LedgerMonthFigures,
  "cashBalance" | "investmentBalance" | "ledgerId" | "monthlyInvestmentTarget"
>;

/** An investment holding and its target share of the portfolio. */
export type ReconciliationHolding = Pick<
  InvestmentAccount,
  "id" | "targetPercent"
>;

export interface ReconciliationInputs {
  /** Entered balances of the cash accounts, keyed by account id. */
  accountBalances: Record<string, number | undefined>;
  /** Accounts outside the cash tiers are ignored. */
  accounts: ReconciliationAccount[];
  /** Contributions already made to investment holdings this month. */
  alreadyInvestedThisMonth: number;
  /** Entered card balances, keyed by card id. Money owed, never cash. */
  cardBalances: Record<string, CardBalances | undefined>;
  cards: CreditCard[];
  /** Entered expense amounts. Not used for fixed expenses. */
  expenseAmounts: Record<string, number | undefined>;
  expenses: ReconciliationExpense[];
  /** Entered actual balances of the holdings, keyed by holding id. */
  holdingBalances: Record<string, number | undefined>;
  holdings: ReconciliationHolding[];
  /**
   * The amounts a past month was saved with. Its fixed expenses keep them;
   * without one, a fixed expense counts at its current amount.
   */
  keptExpenseAmounts?: Record<string, number>;
  ledgers: ReconciliationLedgerFigures[];
  posture: Posture;
}

export interface ReconciliationResult {
  /** Entered balances summed per cash tier. */
  cashBalances: TierCurrentBalances;
  /**
   * Cash still missing after the recommended trade, as a positive amount. The
   * tier targets less this add up to the cash available.
   */
  cashGap: number;
  /** Sum of every ledger's investment target for the month. */
  grossInvestmentTarget: number;
  /** How a recommended buy splits across holdings (empty for a sell). */
  holdingAllocations: AllocationResult[];
  /**
   * Holdings balance less this month's contributions, minus the ledgers'
   * month-start investment portions: the market movement.
   */
  investmentMargin: number;
  /**
   * Ledger cash portions at the month's end, earmarked in long-term cash. An
   * overspent ledger counts as zero.
   */
  ledgerCash: number;
  /** Still to invest this month (+ buy) or to sell (−), after posture. */
  recommendedInvestment: number;
  tierTargets: TierTargets;
  tierTransfers: TierTransfer[];
  /**
   * The figures `recommendedInvestment` was worked out from, under the posture
   * of the save; absent on months saved before it was stored.
   */
  trade?: TradeBreakdown;
  /** Long-term cash beyond its floats and ledger cash; zero when there is a gap. */
  unallocatedCash: number;
}

export interface ReconciliationOutcome {
  completeness: DataCompletenessResult;
  /**
   * Variable expenses with no amount entered, counted at their expected amount
   * (`typicalAmount`).
   */
  estimatedExpenseIds: string[];
  /** The ledgers hold investment money but no holdings are set up. */
  holdingsNeeded: boolean;
  /** Cards with either balance still to enter. */
  missingCardIds: string[];
  missingHoldingIds: string[];
  /**
   * Present only when there is at least one cash account, holdings exist for
   * any ledger investment money, and every account, card and holding balance
   * is entered. Expense amounts are never needed.
   */
  result: ReconciliationResult | undefined;
}
