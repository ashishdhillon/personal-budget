import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { GoalPurchaseHistory } from "@/components/goal-purchase/GoalPurchaseHistory";

const meta: Meta<typeof GoalPurchaseHistory> = {
  component: GoalPurchaseHistory,
  title: "GoalPurchase/GoalPurchaseHistory",
  args: {
    goalName: "Vacation",
    ledgerCashBalance: 5000,
    progress: {
      coveredAmount: 500,
      fundedAvailable: 100,
      fundedPercent: 16,
      isFullySpent: false,
      leftToFund: 2500,
      leftToSpend: 2600,
      owedAmount: 0,
      overTargetAmount: 0,
      remainingTarget: 2600,
      spentAmount: 400,
      standing: "funding",
    },
    purchaseEntries: {
      "tx-1": {
        amount: 400,
        date: "2026-03-09",
        description: "Airfare",
        notes: "Booking ref QX4T7B",
      },
    },
    purchases: [
      { id: "p1", amount: 400, date: "2026-03-09", transactionId: "tx-1" },
    ],
    onDeletePurchase: fn(),
    onEditPurchase: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof GoalPurchaseHistory>;

export const Default: Story = {};

export const ReadOnly: Story = { args: { isReadOnly: true } };
