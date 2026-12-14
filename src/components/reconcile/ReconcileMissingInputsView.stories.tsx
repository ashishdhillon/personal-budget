import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

import { ReconcileMissingInputsView } from "./ReconcileMissingInputsView";

const meta: Meta<typeof ReconcileMissingInputsView> = {
  title: "Reconcile/ReconcileMissingInputsView",
  component: ReconcileMissingInputsView,
};

export default meta;

type Story = StoryObj<typeof ReconcileMissingInputsView>;

export const AccountsExpensesAndHoldings: Story = {
  args: {
    accounts: [
      { id: "a1", name: "Checking", tier: ReconciliationAccountTier.ShortTerm },
      { id: "a2", name: "Savings", tier: ReconciliationAccountTier.Reserve },
    ],
    cards: [{ id: "visa", name: "Visa" }],
    completeness: {
      isComplete: false,
      missingAccountIds: ["a1", "a2"],
      missingExpenseIds: ["e1"],
    },
    expenses: [
      {
        id: "e1",
        name: "Rent",
        type: ReconciliationExpenseType.StatementBalance,
        typicalAmount: 1500,
      },
    ],
    holdings: [
      { currentPercent: 50, id: "h1", name: "Bonds", targetPercent: 40 },
    ],
    missingCardIds: ["visa"],
    missingHoldingIds: ["h1"],
  },
};

export const UpdatingSavedMonth: Story = {
  args: { ...AccountsExpensesAndHoldings.args, isUpdate: true },
};

export const NoAccounts: Story = {
  args: {
    accounts: [],
    cards: [{ id: "visa", name: "Visa" }],
    completeness: {
      isComplete: true,
      missingAccountIds: [],
      missingExpenseIds: [],
    },
    expenses: [],
    holdings: [],
    missingCardIds: [],
    missingHoldingIds: [],
  },
};

export const HoldingsNeeded: Story = {
  args: {
    accounts: [
      { id: "a1", name: "Checking", tier: ReconciliationAccountTier.ShortTerm },
    ],
    cards: [{ id: "visa", name: "Visa" }],
    completeness: {
      isComplete: true,
      missingAccountIds: [],
      missingExpenseIds: [],
    },
    expenses: [],
    holdings: [],
    holdingsNeeded: true,
    missingCardIds: [],
    missingHoldingIds: [],
  },
};
