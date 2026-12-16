import {
  type InvestmentAccount,
  Posture,
} from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import type {
  HoldingSplitRow,
  InvestmentsSummary,
  InvestmentsSummaryData,
  SavedRecommendation,
} from "@/lib/reconciliation/investments-summary";
import type { LedgerMonthFigures } from "@/lib/reconciliation/ledger-month-figures";
import type { TradeBreakdown } from "@/lib/reconciliation/posture-recommendation";
import type { ReconciliationResult } from "@/lib/reconciliation/reconciliation-types";
import type { SaveReconciliationInput } from "@/lib/reconciliation/save-reconciliation";

export function makeInvestmentAccount(
  overrides: Partial<InvestmentAccount> = {},
): InvestmentAccount {
  return {
    id: "acct-stocks",
    name: "US Stocks (VTI)",
    targetPercent: 60,
    ...overrides,
  };
}

export function makeLedgerMonthFigures(
  overrides: Partial<LedgerMonthFigures> = {},
): LedgerMonthFigures {
  return {
    cashBalance: 2000,
    cashCap: 2000,
    investmentBalance: 6400,
    ledgerId: "ledger-primary",
    ledgerName: "Primary",
    monthlyInvestmentTarget: 450,
    ...overrides,
  };
}

export function makeHoldingSplitRow(
  overrides: Partial<HoldingSplitRow> = {},
): HoldingSplitRow {
  return {
    accountId: "acct-stocks",
    accountName: "US Stocks (VTI)",
    amount: 330,
    ...overrides,
  };
}

/** A Balanced buy of $330: the ledgers' $450, less $120 ahead. */
export function makeTradeBreakdown(
  overrides: Partial<TradeBreakdown> = {},
): TradeBreakdown {
  return {
    ahead: 0,
    alreadyInvestedThisMonth: 0,
    amount: 330,
    cashGap: 0,
    ledgerTarget: 450,
    margin: 120,
    posture: Posture.Balanced,
    rule: "balancedBuy",
    ...overrides,
  };
}

export function makeSavedRecommendation(
  overrides: Partial<SavedRecommendation> = {},
): SavedRecommendation {
  return {
    change: undefined,
    holdingSplit: [makeHoldingSplitRow()],
    recommendedAmount: 330,
    trade: makeTradeBreakdown(),
    ...overrides,
  };
}

export function makeInvestmentsSummary(
  overrides: Partial<InvestmentsSummary> = {},
): InvestmentsSummary {
  return {
    buysTotal: 450,
    recommendation: undefined,
    sellsTotal: 120,
    totalInvested: 6400,
    ...overrides,
  };
}

export function makeInvestmentsSummaryData(
  overrides: Partial<InvestmentsSummaryData> = {},
): InvestmentsSummaryData {
  return {
    accounts: [makeInvestmentAccount()],
    ledgerFigures: [makeLedgerMonthFigures()],
    posture: Posture.Balanced,
    summary: makeInvestmentsSummary(),
    ...overrides,
  };
}

export function makeReconciliationResult(
  overrides: Partial<ReconciliationResult> = {},
): ReconciliationResult {
  return {
    cashBalances: { longTerm: 12000, reserve: 3000, shortTerm: 1500 },
    cashGap: 0,
    grossInvestmentTarget: 450,
    holdingAllocations: [{ accountId: "holding-a", allocatedAmount: 320 }],
    investmentMargin: 85,
    ledgerCash: 2000,
    recommendedInvestment: 320,
    tierTargets: { longTerm: 11500, reserve: 3200, shortTerm: 1800 },
    tierTransfers: [
      {
        amount: 300,
        from: ReconciliationAccountTier.LongTerm,
        to: ReconciliationAccountTier.ShortTerm,
      },
    ],
    unallocatedCash: 9500,
    ...overrides,
  };
}

export function makeSaveReconciliationInput(
  overrides: Partial<SaveReconciliationInput> = {},
): SaveReconciliationInput {
  return {
    accountBalances: { "account-a": 1500 },
    alreadyInvestedThisMonth: 130,
    cardBalances: {
      "card-a": { statementBalance: 480, totalBalance: 730 },
    },
    expenseAmounts: { "expense-a": 240 },
    holdingBalances: { "holding-a": 6650 },
    result: makeReconciliationResult(),
    ...overrides,
  };
}

export function makeReconciliation(
  overrides: Partial<Reconciliation> = {},
): Reconciliation {
  return {
    ...makeSaveReconciliationInput(),
    month: "2026-11",
    savedAt: new Date("2026-11-30T18:00:00.000Z"),
    ...overrides,
  };
}
