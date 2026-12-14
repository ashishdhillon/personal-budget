import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

import { ReconcileView } from "./ReconcileView";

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
  { currentPercent: 70, id: "stocks", name: "Total market", targetPercent: 60 },
  { currentPercent: 30, id: "bonds", name: "Bonds", targetPercent: 40 },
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
    cardBalances: { visa: { statementBalance: 500 } },
    cards: [{ id: "visa", name: "Visa" }],
    expenseAmounts: {},
    expenses,
    holdingBalances: { stocks: 8400 },
    holdings,
    month: "2026-05",
    onAccountBalanceChange: () => undefined,
    onAlreadyInvestedChange: () => undefined,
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
        missingExpenseIds: ["rent"],
      },
      holdingsNeeded: false,
      missingCardIds: ["visa"],
      missingHoldingIds: ["bonds"],
      result: undefined,
    },
    posture: Posture.Balanced,
    saveBar: { hasUnsavedChanges: true, onSave: () => undefined },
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
    cardBalances: { visa: { statementBalance: 0, totalBalance: 0 } },
    holdingBalances: { bonds: 3600, stocks: 8400 },
    expenseAmounts: { rent: 1600 },
    outcome: {
      completeness: {
        isComplete: true,
        missingAccountIds: [],
        missingExpenseIds: [],
      },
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
    saveBar: {
      isComplete: true,
      onSave: () => undefined,
      savedAt: new Date("2026-05-31T18:00:00.000Z"),
    },
  },
};

export const SavedResultCanBeUpdated: Story = {
  args: {
    ...Complete.args,
    saveBar: {
      canUpdateResult: true,
      isComplete: true,
      onSave: () => undefined,
      savedAt: new Date("2026-05-31T18:00:00.000Z"),
    },
    savedResultDifference: "canUpdate",
  },
};

export const SavedElsewhere: Story = {
  args: {
    ...Complete.args,
    saveBar: {
      hasUnsavedChanges: true,
      isComplete: true,
      onSave: () => undefined,
      savedAt: new Date("2026-05-31T18:00:00.000Z"),
    },
    savedElsewhere: {
      changes: [
        {
          entered: 3000,
          id: "account-a1",
          label: "Checking",
          saved: 6200,
        },
      ],
      onKeepEdits: () => undefined,
      onUseSaved: () => undefined,
      savedAt: new Date("2026-05-31T18:00:00.000Z"),
    },
  },
};

export const Loading: Story = {
  args: { ...MissingInputs.args, isLoading: true },
};

export const LoadError: Story = {
  args: { ...MissingInputs.args, hasError: true },
};
