import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { GoalCard } from "@/components/goals/GoalCard";

const meta: Meta<typeof GoalCard> = {
  component: GoalCard,
  title: "Goals/GoalCard",
};

export default meta;
type Story = StoryObj<typeof GoalCard>;

const baseGoal = {
  id: "goal-1",
  ledgerId: "ledger-1",
  name: "Emergency Fund",
  targetAmount: 10000,
  priority: 1,
  kind: "single" as const,
  owedAmount: 0,
  purchases: [],
  closedPeriods: [],
};

export const PartiallyFunded: Story = {
  args: {
    goal: { ...baseGoal, fundedAmount: 3500 },
    ledgerName: "Primary",
  },
};

export const TargetAboveCashCap: Story = {
  args: {
    goal: { ...baseGoal, fundedAmount: 3500 },
    ledgerCashCap: 5000,
    ledgerName: "Primary",
  },
};

export const MostlyFunded: Story = {
  args: {
    goal: { ...baseGoal, fundedAmount: 9000 },
    ledgerName: "Primary",
  },
};

export const FullyFunded: Story = {
  args: {
    goal: { ...baseGoal, fundedAmount: 10000 },
    ledgerName: "Primary",
  },
};

/** Purchases well past the target: it reads as overspent, not funded. */
export const Overspent: Story = {
  args: {
    goal: {
      ...baseGoal,
      name: "Silverthorne Ski Trip",
      kind: "multi" as const,
      targetAmount: 3000,
      fundedAmount: 7228.96,
      owedAmount: 0,
      purchases: [
        { id: "p1", amount: 5025.31, date: "2026-11-24" },
        { id: "p2", amount: 2203.65, date: "2026-12-16" },
      ],
    },
    ledgerName: "Spending",
  },
};

export const FullyFundedSinglePurchase: Story = {
  args: {
    goal: {
      id: "goal-2",
      ledgerId: "ledger-2",
      name: "New Laptop",
      targetAmount: 1500,
      fundedAmount: 1500,
      owedAmount: 0,
      priority: 2,
      kind: "single" as const,
      purchases: [],
      closedPeriods: [],
    },
    ledgerName: "Tech Fund",
  },
};

export const UnfundedHighPriority: Story = {
  args: {
    goal: {
      id: "goal-3",
      ledgerId: "ledger-1",
      name: "Vacation to Japan",
      targetAmount: 5000,
      fundedAmount: 0,
      owedAmount: 0,
      priority: 1,
      kind: "single" as const,
      purchases: [],
      closedPeriods: [],
    },
    ledgerName: "Travel",
  },
};

export const Closed: Story = {
  args: {
    goal: {
      id: "goal-5",
      ledgerId: "ledger-1",
      name: "Concert tickets",
      targetAmount: 150,
      fundedAmount: 150,
      owedAmount: 0,
      priority: 1,
      kind: "single" as const,
      closedAt: "2026-02-20",
      closedPeriods: [],
      purchases: [{ id: "p1", amount: 150, date: "2026-02-20" }],
    },
    ledgerName: "Emergency Fund",
  },
};

/** Spent before it was fully funded: filled at its own priority. */
export const Owed: Story = {
  args: {
    goal: {
      ...baseGoal,
      name: "Flights to Lisbon",
      kind: "multi" as const,
      targetAmount: 1200,
      fundedAmount: 450,
      owedAmount: 750,
      purchases: [
        { id: "p1", amount: 1200, date: "2026-11-24", transactionId: "t1" },
      ],
    },
    ledgerName: "Travel",
  },
};

/** Closed while spent ahead: later deposits keep filling it. */
export const ClosedOwed: Story = {
  args: {
    goal: {
      ...baseGoal,
      name: "Flights to Lisbon",
      targetAmount: 1200,
      fundedAmount: 450,
      owedAmount: 750,
      closedAt: "2026-11-24",
      purchases: [
        { id: "p1", amount: 1200, date: "2026-11-24", transactionId: "t1" },
      ],
    },
    ledgerName: "Travel",
  },
};
