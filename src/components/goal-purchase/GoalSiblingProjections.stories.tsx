import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { GoalSiblingProjections } from "@/components/goal-purchase/GoalSiblingProjections";

const meta: Meta<typeof GoalSiblingProjections> = {
  component: GoalSiblingProjections,
  title: "GoalPurchase/GoalSiblingProjections",
};

export default meta;
type Story = StoryObj<typeof GoalSiblingProjections>;

const referenceDate = new Date(2025, 5, 1);

const purchasedGoal = {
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

export const WithSiblings: Story = {
  args: {
    monthlyAllocation: 400,
    purchasedGoal,
    referenceDate,
    siblingGoals,
  },
};

export const NoAllocation: Story = {
  args: {
    monthlyAllocation: 0,
    purchasedGoal,
    referenceDate,
    siblingGoals,
  },
};

export const WithFundedSibling: Story = {
  args: {
    monthlyAllocation: 400,
    purchasedGoal,
    referenceDate,
    siblingGoals: [
      ...siblingGoals,
      {
        id: "goal-4",
        ledgerId: "ledger-1",
        name: "Headphones (Funded)",
        targetAmount: 200,
        fundedAmount: 200,
        owedAmount: 0,
        priority: 4,
        kind: "single" as const,
        purchases: [],
        closedPeriods: [],
      },
    ],
  },
};
