import {
  type ClosedMonth,
  closedMonthToFirebase,
} from "@/lib/firebase/schema/closed-months";
import {
  type InvestmentAccount,
  Posture,
} from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import type {
  FirebaseReconciliation,
  Reconciliation,
} from "@/lib/firebase/schema/reconciliations";
import type {
  HoldingSplitRow,
  InvestmentsSummary,
  InvestmentsSummaryData,
  Recommendation,
} from "@/lib/reconciliation/investments-summary";
import type { LedgerMonthFigures } from "@/lib/reconciliation/ledger-month-figures";
import type { TradeBreakdown } from "@/lib/reconciliation/posture-recommendation";
import type { ReconciliationResult } from "@/lib/reconciliation/reconciliation-types";

export function makeInvestmentAccount(
  overrides: Partial<InvestmentAccount> = {},
): InvestmentAccount {
  return {
    id: "acct-stocks",
    name: "US Stocks",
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
    accountName: "US Stocks",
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

export function makeRecommendation(
  overrides: Partial<Recommendation> = {},
): Recommendation {
  return {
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
    recommendation: { missing: "balances" },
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

export function makeReconciliation(
  overrides: Partial<Reconciliation> = {},
): Reconciliation {
  return {
    accountBalances: { "account-a": 1500 },
    alreadyInvestedThisMonth: 130,
    cardBalances: {
      "card-a": { statementBalance: 480, totalBalance: 730 },
    },
    expenseAmounts: { "expense-a": 240 },
    holdingBalances: { "holding-a": 6650 },
    month: "2026-11",
    updatedAt: new Date("2026-11-30T18:00:00.000Z"),
    ...overrides,
  };
}

/** A closed month: Checking and the Rewards Card entered, Electric estimated. */
export function makeClosedMonth(
  overrides: Partial<ClosedMonth> = {},
): ClosedMonth {
  return {
    accounts: [{ balance: 5000, id: "account-a", name: "Checking" }],
    alreadyInvested: 130,
    cards: [
      {
        id: "card-a",
        name: "Rewards Card",
        statementBalance: 480,
        totalBalance: 730,
      },
    ],
    closedAt: new Date("2026-11-01T12:00:00.000Z"),
    expenses: [
      { amount: 1900, estimated: false, id: "rent", name: "Rent" },
      { amount: 95, estimated: true, id: "electric", name: "Electric" },
    ],
    holdings: [{ balance: 6650, id: "holding-a", name: "Index Fund" }],
    outcome: {
      completeness: { isComplete: true, missingAccountIds: [] },
      estimatedExpenseIds: ["electric"],
      holdingsNeeded: false,
      missingCardIds: [],
      missingHoldingIds: [],
      result: makeReconciliationResult(),
    },
    posture: Posture.Balanced,
    ...overrides,
  };
}

/** The reconciliation as RTDB stores it, for faking a stored month. */
export function toStoredReconciliation({
  closed,
  month: _month,
  updatedAt,
  ...inputs
}: Reconciliation): FirebaseReconciliation {
  return {
    ...inputs,
    ...(closed !== undefined ? { closed: closedMonthToFirebase(closed) } : {}),
    ...(updatedAt !== undefined ? { updatedAt: updatedAt.toISOString() } : {}),
  };
}
