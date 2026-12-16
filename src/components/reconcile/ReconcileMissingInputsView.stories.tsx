import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileMissingInputsView } from "@/components/reconcile/ReconcileMissingInputsView";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

const meta: Meta<typeof ReconcileMissingInputsView> = {
  title: "Reconcile/ReconcileMissingInputsView",
  component: ReconcileMissingInputsView,
};

export default meta;

type Story = StoryObj<typeof ReconcileMissingInputsView>;

export const AccountsCardsAndHoldings: Story = {
  args: {
    accounts: [
      { id: "a1", name: "Checking", tier: ReconciliationAccountTier.ShortTerm },
      { id: "a2", name: "Savings", tier: ReconciliationAccountTier.Reserve },
    ],
    cards: [{ id: "rewards", name: "Rewards Card" }],
    completeness: {
      isComplete: false,
      missingAccountIds: ["a1", "a2"],
    },
    holdings: [{ id: "h1", name: "Bonds", targetPercent: 40 }],
    missingCardIds: ["rewards"],
    missingHoldingIds: ["h1"],
  },
};

export const UpdatingSavedMonth: Story = {
  args: { ...AccountsCardsAndHoldings.args, isUpdate: true },
};

export const NoAccounts: Story = {
  args: {
    accounts: [],
    cards: [{ id: "rewards", name: "Rewards Card" }],
    completeness: {
      isComplete: true,
      missingAccountIds: [],
    },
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
    cards: [{ id: "rewards", name: "Rewards Card" }],
    completeness: {
      isComplete: true,
      missingAccountIds: [],
    },
    holdings: [],
    holdingsNeeded: true,
    missingCardIds: [],
    missingHoldingIds: [],
  },
};
