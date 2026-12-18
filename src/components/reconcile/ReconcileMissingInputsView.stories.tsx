import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileMissingInputsView } from "@/components/reconcile/ReconcileMissingInputsView";

const meta: Meta<typeof ReconcileMissingInputsView> = {
  title: "Reconcile/ReconcileMissingInputsView",
  component: ReconcileMissingInputsView,
};

export default meta;

type Story = StoryObj<typeof ReconcileMissingInputsView>;

export const AccountsCardsAndHoldings: Story = {
  args: {
    accounts: [
      { id: "a1", name: "Checking" },
      { id: "a2", name: "Savings" },
    ],
    cards: [{ id: "rewards", name: "Rewards Card" }],
    completeness: {
      isComplete: false,
      missingAccountIds: ["a1", "a2"],
    },
    holdings: [{ id: "h1", name: "Bonds" }],
    missingCardIds: ["rewards"],
    missingHoldingIds: ["h1"],
  },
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

export const UnreadableHolding: Story = {
  args: {
    accounts: [{ id: "a1", name: "Checking" }],
    cards: [],
    completeness: {
      isComplete: true,
      missingAccountIds: [],
    },
    hasUnreadableHolding: true,
    holdings: [{ id: "h1", name: "Bonds" }],
    missingCardIds: [],
    missingHoldingIds: [],
  },
};

export const HoldingsNeeded: Story = {
  args: {
    accounts: [{ id: "a1", name: "Checking" }],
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

export const Closed: Story = {
  args: {
    accounts: [{ id: "a1", name: "Checking" }],
    cards: [{ id: "rewards", name: "Rewards Card" }],
    completeness: {
      isComplete: false,
      missingAccountIds: ["a1"],
    },
    holdings: [],
    isClosed: true,
    missingCardIds: ["rewards"],
    missingHoldingIds: [],
  },
};
