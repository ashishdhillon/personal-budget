import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileView } from "@/components/reconcile/ReconcileView";
import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";
import { makeClosedMonth } from "@/lib/reconciliation/fixtures";

const meta: Meta<typeof ReconcileView> = {
  title: "Reconcile/ReconcileView",
  component: ReconcileView,
  parameters: {
    layout: "fullscreen",
  },
};

export default meta;

type Story = StoryObj<typeof ReconcileView>;

const accounts = [
  {
    id: "checking",
    name: "Checking",
    targetFloat: 1000,
    tier: ReconciliationAccountTier.ShortTerm,
  },
  {
    id: "savings",
    name: "Savings",
    targetFloat: 2000,
    tier: ReconciliationAccountTier.Reserve,
  },
  {
    id: "mm",
    name: "Money market",
    tier: ReconciliationAccountTier.LongTerm,
  },
];
const holdings = [
  { id: "stocks", name: "Total market", targetPercent: 60 },
  { id: "bonds", name: "Bonds", targetPercent: 40 },
];
const expenses = [
  {
    id: "rent",
    name: "Rent",
    type: ReconciliationExpenseType.StatementBalance,
    typicalAmount: 1500,
  },
];

export const MissingInputs: Story = {
  args: {
    accountBalances: { checking: 3000 },
    accounts,
    alreadyInvested: undefined,
    cardBalances: { rewards: { statementBalance: 500 } },
    cards: [{ id: "rewards", name: "Rewards Card" }],
    expenseAmounts: {},
    expenses,
    fieldSaves: { "accountBalances/checking": { edit: 1, state: "saving" } },
    holdingBalances: { stocks: 8400 },
    holdings,
    latestMonth: "2026-12",
    month: "2026-05",
    onAccountBalanceChange: () => undefined,
    onAlreadyInvestedChange: () => undefined,
    onRetrySave: () => undefined,
    onCardBalancesChange: () => undefined,
    onEditExpense: () => undefined,
    onExpenseAmountChange: () => undefined,
    onHoldingBalanceChange: () => undefined,
    onMonthChange: () => undefined,
    onNewExpense: () => undefined,
    outcome: {
      completeness: {
        isComplete: false,
        missingAccountIds: ["savings", "mm"],
      },
      estimatedExpenseIds: ["rent"],
      holdingsNeeded: false,
      missingCardIds: ["rewards"],
      missingHoldingIds: ["bonds"],
      result: undefined,
    },
    posture: Posture.Balanced,
    saveStatus: { status: "saving" },
  },
};

export const Complete: Story = {
  args: {
    ...MissingInputs.args,
    accountBalances: {
      checking: 3000,
      mm: 5000,
      savings: 1000,
    },
    alreadyInvested: 50,
    cardBalances: { rewards: { statementBalance: 0, totalBalance: 0 } },
    holdingBalances: { bonds: 3600, stocks: 8400 },
    expenseAmounts: { rent: 1600 },
    outcome: {
      completeness: {
        isComplete: true,
        missingAccountIds: [],
      },
      estimatedExpenseIds: [],
      holdingsNeeded: false,
      missingCardIds: [],
      missingHoldingIds: [],
      result: {
        cashBalances: { longTerm: 5000, reserve: 1000, shortTerm: 3000 },
        cashGap: 0,
        grossInvestmentTarget: 400,
        holdingAllocations: [
          { accountId: "stocks", allocatedAmount: 0 },
          { accountId: "bonds", allocatedAmount: 230 },
        ],
        investmentMargin: 120,
        ledgerCash: 250,
        recommendedInvestment: 230,
        tierTargets: { longTerm: 4170, reserve: 2000, shortTerm: 2600 },
        tierTransfers: [
          {
            amount: 400,
            from: ReconciliationAccountTier.ShortTerm,
            to: ReconciliationAccountTier.Reserve,
          },
          {
            amount: 600,
            from: ReconciliationAccountTier.LongTerm,
            to: ReconciliationAccountTier.Reserve,
          },
        ],
        unallocatedCash: 3920,
      },
    },
    saveStatus: {
      status: "saved",
      updatedAt: new Date("2026-05-31T18:00:00.000Z"),
    },
  },
};

export const SaveFailed: Story = {
  args: {
    ...Complete.args,
    fieldSaves: { "expenseAmounts/rent": { edit: 2, state: "failed" } },
    saveStatus: {
      status: "idle",
      updatedAt: new Date("2026-05-31T18:00:00.000Z"),
    },
  },
};

export const Loading: Story = {
  args: { ...MissingInputs.args, isLoading: true },
};

export const LoadError: Story = {
  args: { ...MissingInputs.args, hasError: true },
};

export const ClosedMonth: Story = {
  args: {
    ...Complete.args,
    closedMonth: makeClosedMonth(),
    isMonthOver: true,
    month: "2026-11",
  },
};

export const EndedWithNothingEntered: Story = {
  args: { ...MissingInputs.args, isMonthOver: true, month: "2026-10" },
};
