import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { GoalPurchaseSummary } from "@/components/goal-purchase/GoalPurchaseSummary";

const meta: Meta<typeof GoalPurchaseSummary> = {
  component: GoalPurchaseSummary,
  title: "GoalPurchase/GoalPurchaseSummary",
};

export default meta;
type Story = StoryObj<typeof GoalPurchaseSummary>;

export const NothingSpent: Story = {
  args: {
    ledgerCashBalance: 10000,
    purchaseEntries: {
      t1: {
        description: "Airfare",
        notes: "Lisbon, return. Booking ref QX4T7B",
      },
      t2: { description: "Airport transfer" },
    },
    progress: {
      coveredAmount: 1200,
      fundedAvailable: 1200,
      fundedPercent: 40,
      isFullySpent: false,
      leftToFund: 1800,
      leftToSpend: 3000,
      owedAmount: 0,
      overTargetAmount: 0,
      remainingTarget: 3000,
      spentAmount: 0,
      standing: "funding",
    },
    purchases: [],
  },
};

export const PartlySpent: Story = {
  args: {
    ledgerCashBalance: 10000,
    purchaseEntries: {
      t1: {
        description: "Airfare",
        notes: "Lisbon, return. Booking ref QX4T7B",
      },
      t2: { description: "Airport transfer" },
    },
    progress: {
      coveredAmount: 1200,
      fundedAvailable: 474.5,
      fundedPercent: 40,
      isFullySpent: false,
      leftToFund: 1800,
      leftToSpend: 2274.5,
      owedAmount: 0,
      overTargetAmount: 0,
      remainingTarget: 2274.5,
      spentAmount: 725.5,
      standing: "funding",
    },
    purchases: [
      {
        id: "p1",
        amount: 640,
        date: "2026-03-09",
        transactionId: "t1",
      },
      {
        id: "p2",
        amount: 85.5,
        date: "2026-04-02",
        transactionId: "t2",
      },
    ],
  },
};

export const SpentBeyondFunding: Story = {
  args: {
    ledgerCashBalance: 10000,
    purchaseEntries: {
      t1: {
        description: "Airfare",
        notes: "Lisbon, return. Booking ref QX4T7B",
      },
      t2: { description: "Airport transfer" },
    },
    progress: {
      coveredAmount: 900,
      fundedAvailable: 0,
      fundedPercent: 30,
      isFullySpent: false,
      leftToFund: 2100,
      leftToSpend: 2100,
      owedAmount: 0,
      overTargetAmount: 0,
      remainingTarget: 2100,
      spentAmount: 900,
      standing: "funding",
    },
    purchases: [
      { id: "p1", amount: 900, date: "2026-03-09", transactionId: "t1" },
    ],
  },
};

export const FundedBeyondCash: Story = {
  args: {
    ledgerCashBalance: 200,
    purchaseEntries: {
      t1: {
        description: "Airfare",
        notes: "Lisbon, return. Booking ref QX4T7B",
      },
      t2: { description: "Airport transfer" },
    },
    progress: {
      coveredAmount: 1200,
      fundedAvailable: 474.5,
      fundedPercent: 40,
      isFullySpent: false,
      leftToFund: 1800,
      leftToSpend: 2274.5,
      owedAmount: 0,
      overTargetAmount: 0,
      remainingTarget: 2274.5,
      spentAmount: 725.5,
      standing: "funding",
    },
    purchases: [
      {
        id: "p1",
        amount: 725.5,
        date: "2026-03-09",
        transactionId: "t1",
      },
    ],
  },
};

export const SpentBeyondTarget: Story = {
  args: {
    ledgerCashBalance: 10000,
    purchaseEntries: {
      t1: {
        description: "Airfare",
        notes: "Lisbon, return. Booking ref QX4T7B",
      },
    },
    progress: {
      coveredAmount: 3150,
      fundedAvailable: 0,
      fundedPercent: 100,
      isFullySpent: true,
      leftToFund: 0,
      leftToSpend: 0,
      owedAmount: 0,
      overTargetAmount: 150,
      remainingTarget: -150,
      spentAmount: 3150,
      standing: "overspent",
    },
    purchases: [
      { id: "p1", amount: 3150, date: "2026-03-09", transactionId: "t1" },
    ],
  },
};

/** Bought ahead of its funding: shows what it still owes. */
export const Owed: Story = {
  args: {
    ledgerCashBalance: 10000,
    purchaseEntries: { t1: { description: "Airfare" } },
    progress: {
      coveredAmount: 450,
      fundedAvailable: 0,
      fundedPercent: 37,
      isFullySpent: true,
      leftToFund: 750,
      leftToSpend: 0,
      owedAmount: 750,
      overTargetAmount: 0,
      remainingTarget: 0,
      spentAmount: 1200,
      standing: "owed",
    },
    purchases: [
      { id: "p1", amount: 1200, date: "2026-03-09", transactionId: "t1" },
    ],
  },
};
