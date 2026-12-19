import type { DashboardViewProps } from "@/components/dashboard/DashboardView/DashboardView";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import {
  makeClosedMonth,
  makeInvestmentAccount,
  makeInvestmentsSummary,
  makeInvestmentsSummaryData,
  makeRecommendation,
  makeReconciliationResult,
} from "@/lib/reconciliation/fixtures";
import type { ReconciliationOutcome } from "@/lib/reconciliation/reconciliation-types";
import type { Ledger } from "@/lib/types";

export function makeDashboardLedger(overrides: Partial<Ledger> = {}): Ledger {
  return {
    cashBalance: 1200,
    id: "ledger-1",
    investmentBalance: 300,
    name: "Everyday",
    ...overrides,
  };
}

export function makeDashboardGoal(
  overrides: Partial<FundedSavingsGoal> = {},
): FundedSavingsGoal {
  return {
    closedPeriods: [],
    fundedAmount: 400,
    id: "goal-1",
    kind: "single",
    ledgerId: "ledger-1",
    name: "Vacation",
    owedAmount: 0,
    priority: 1,
    purchases: [],
    targetAmount: 1000,
    ...overrides,
  };
}

export function makeOutcome(
  overrides: Partial<ReconciliationOutcome> = {},
): ReconciliationOutcome {
  return {
    completeness: { isComplete: true, missingAccountIds: [] },
    estimatedExpenseIds: [],
    holdingsNeeded: false,
    missingCardIds: [],
    missingHoldingIds: [],
    result: makeReconciliationResult(),
    ...overrides,
  };
}

/** Every area filled in, with nothing that needs attention. */
export function makeDashboardProps(
  overrides: Partial<DashboardViewProps> = {},
): DashboardViewProps {
  return {
    accounts: {
      accounts: [
        {
          id: "checking",
          name: "Checking",
          tier: ReconciliationAccountTier.ShortTerm,
        },
        {
          id: "savings",
          name: "Savings",
          tier: ReconciliationAccountTier.Reserve,
        },
      ],
      status: "ready",
    },
    annuities: {
      annuities: [420, 15.5].map((monthlyAmount) => ({
        durationMonths: undefined,
        monthlyAmount,
        startDate: new Date(2025, 5, 1),
      })),
      status: "ready",
    },
    expenses: { count: 4, status: "ready" },
    goals: {
      goals: [
        makeDashboardGoal(),
        makeDashboardGoal({ fundedAmount: 1000, id: "goal-2", name: "Laptop" }),
      ],
      status: "ready",
    },
    investments: {
      data: makeInvestmentsSummaryData({
        accounts: [
          makeInvestmentAccount(),
          makeInvestmentAccount({
            id: "acct-bonds",
            name: "Bonds",
            targetPercent: 40,
          }),
        ],
        holdingSnapshot: {
          holdingBalances: { "acct-bonds": 3500, "acct-stocks": 6500 },
          month: "2026-10",
        },
        summary: makeInvestmentsSummary({
          recommendation: makeRecommendation({ recommendedAmount: 330 }),
        }),
      }),
      status: "ready",
    },
    ledgers: {
      ledgers: [
        makeDashboardLedger(),
        makeDashboardLedger({ cashBalance: 500, id: "ledger-2", name: "Car" }),
      ],
      status: "ready",
    },
    reconcile: {
      hasCashAccounts: true,
      lastClosed: makeClosedMonth(),
      lastMonth: "2026-10",
      outcome: makeOutcome(),
      status: "ready",
    },
    ...overrides,
  };
}

/** A new user's dashboard: nothing set up yet. */
export function makeEmptyDashboardProps(): DashboardViewProps {
  return {
    accounts: { accounts: [], status: "ready" },
    annuities: { annuities: [], status: "ready" },
    expenses: { count: 0, status: "ready" },
    goals: { goals: [], status: "ready" },
    investments: {
      data: makeInvestmentsSummaryData({ accounts: [], ledgerFigures: [] }),
      status: "ready",
    },
    ledgers: { ledgers: [], status: "ready" },
    reconcile: {
      hasCashAccounts: false,
      lastMonth: "2026-10",
      outcome: makeOutcome({ result: undefined }),
      status: "ready",
    },
  };
}
