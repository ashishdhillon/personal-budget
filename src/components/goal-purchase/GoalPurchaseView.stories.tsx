import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import { GoalPurchaseView } from "@/components/goal-purchase/GoalPurchaseView";

const meta: Meta<typeof GoalPurchaseView> = {
  component: GoalPurchaseView,
  title: "GoalPurchase/GoalPurchaseView",
  args: {
    ledgers: [
      { id: "ledger-1", name: "Tech Fund" },
      { id: "ledger-2", name: "Travel" },
    ],
    onClose: fn(),
    onDeletePurchase: fn(),
    onEditGoal: fn(),
    onEditPurchase: fn(),
    onKindChange: fn(),
    onReopen: fn(),
    onSubmit: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof GoalPurchaseView>;

const baseGoal = {
  id: "goal-1",
  ledgerId: "ledger-1",
  name: "Monitor",
  targetAmount: 1599,
  fundedAmount: 1599,
  owedAmount: 0,
  priority: 1,
  kind: "single" as const,
  purchases: [],
  closedPeriods: [],
};

const siblingGoals = [
  {
    id: "goal-2",
    ledgerId: "ledger-1",
    name: "Laptop",
    targetAmount: 2499,
    fundedAmount: 1200,
    owedAmount: 0,
    priority: 2,
    kind: "single" as const,
    purchases: [],
    closedPeriods: [],
  },
  {
    id: "goal-3",
    ledgerId: "ledger-1",
    name: "Mechanical Keyboard",
    targetAmount: 350,
    fundedAmount: 100,
    owedAmount: 0,
    priority: 3,
    kind: "single" as const,
    purchases: [],
    closedPeriods: [],
  },
];

const referenceDate = new Date(2025, 5, 1);

export const NoSiblings: Story = {
  args: {
    goal: baseGoal,
    ledgerCashBalance: 2000,
    ledgerName: "Tech Fund",
    purchaseEntries: {},
    monthlyAllocation: 400,
    referenceDate,
    siblingGoals: [],
  },
};

export const WithSiblings: Story = {
  args: {
    goal: baseGoal,
    ledgerCashBalance: 2000,
    ledgerName: "Tech Fund",
    purchaseEntries: {},
    monthlyAllocation: 400,
    referenceDate,
    siblingGoals,
  },
};

export const TargetAboveCashCap: Story = {
  args: {
    goal: baseGoal,
    ledgerCashBalance: 2000,
    ledgerCashCap: 500,
    ledgerName: "Tech Fund",
    purchaseEntries: {},
    monthlyAllocation: 400,
    referenceDate,
    siblingGoals: [],
  },
};

export const InsufficientCash: Story = {
  args: {
    goal: baseGoal,
    ledgerCashBalance: 0,
    ledgerName: "Tech Fund",
    purchaseEntries: {},
    monthlyAllocation: 400,
    referenceDate,
    siblingGoals,
  },
};

export const PartlySpent: Story = {
  args: {
    goal: {
      ...baseGoal,
      name: "Trip to Lisbon",
      targetAmount: 3000,
      fundedAmount: 1200,
      owedAmount: 0,
      kind: "multi",
      purchases: [
        {
          id: "p1",
          amount: 640,
          date: "2026-03-09",
          transactionId: "txn-1",
        },
        { id: "p2", amount: 85.5, date: "2026-04-02", transactionId: "txn-2" },
      ],
    },
    ledgerCashBalance: 2000,
    ledgerName: "Travel",
    purchaseEntries: {
      "txn-1": {
        amount: 640,
        date: "2026-03-09",
        description: "Airfare",
        notes: "Lisbon, return. Booking ref QX4T7B",
      },
      "txn-2": {
        amount: 85.5,
        date: "2026-04-02",
        description: "Airport transfer",
      },
    },
    monthlyAllocation: 400,
    referenceDate,
    siblingGoals,
  },
};

export const Closed: Story = {
  args: {
    goal: {
      ...baseGoal,
      name: "Concert tickets",
      targetAmount: 150,
      fundedAmount: 150,
      owedAmount: 0,
      closedAt: "2026-02-20",
      purchases: [
        { id: "p1", amount: 150, date: "2026-02-20", transactionId: "txn-1" },
      ],
    },
    ledgerCashBalance: 2000,
    ledgerName: "Emergency Fund",
    purchaseEntries: {
      "txn-1": {
        amount: 150,
        date: "2026-02-20",
        description: "Concert tickets",
      },
    },
    monthlyAllocation: 400,
    referenceDate,
    siblingGoals: [],
  },
};
